import { encode, sampleRefs, takeLaneRanges } from '../sync/setXml.mjs'

// Returns a set's XML with its take lanes emptied and every sample in
// `linkFor` pointed at its copy in the new project. Nothing else changes.
//   linkFor(ref)  the sample's place in the project ("Samples/..."), or undefined
//   folder        the new project folder, as Ableton will see it
export function relinkSet(xml, { linkFor, folder }) {
  const lanes = takeLaneRanges(xml)
  const edits = lanes.map((range) => emptyLanes(xml, range)).filter(Boolean)
  for (const ref of sampleRefs(xml, lanes)) {
    const to = ref.heard && linkFor(ref)
    if (to) edits.push({ start: ref.start, end: ref.end, text: relinked(xml.slice(ref.start, ref.end), ref, to, folder) })
  }
  edits.sort((a, b) => a.start - b.start)

  const parts = []
  let at = 0
  for (const edit of edits) {
    parts.push(xml.slice(at, edit.start), edit.text)
    at = edit.end
  }
  parts.push(xml.slice(at))
  return parts.join('')
}

// <TakeLanes><TakeLanes>...lanes...</TakeLanes>...</TakeLanes> keeps its
// wrapper and loses the lanes, which is what Live saves after you delete them.
function emptyLanes(xml, { start, end }) {
  const block = xml.slice(start, end)
  const from = block.indexOf('<TakeLanes>', 1)
  const to = block.lastIndexOf('</TakeLanes>', block.length - '</TakeLanes>'.length - 1)
  if (from < 0 || to < from) return null
  return { start: start + from, end: start + to + '</TakeLanes>'.length, text: '<TakeLanes />' }
}

// A function as the replacement, so "$" in a filename stays a "$".
const setValue = (block, tag, value) =>
  block.replace(new RegExp(`(<${tag} Value=")[^"]*"`), (_, before) => `${before}${encode(String(value))}"`)

function relinked(block, ref, to, folder) {
  if (ref.layout === 'new') {
    let next = setValue(block, 'RelativePathType', 3)
    next = setValue(next, 'RelativePath', to)
    next = setValue(next, 'Path', `${folder}/${to}`)
    return next
  }
  // Live 10 and older. A file already in the project is found by its folder
  // list, which hasn't changed.
  if (ref.relativeType === 3 && ref.relative === to) return block
  const dirs = to.split('/')
  const name = dirs.pop()
  let next = setValue(block, 'HasRelativePath', 'true')
  next = setValue(next, 'RelativePathType', 3)
  next = setValue(next, 'Name', name)
  next = setFolders(next, 'RelativePath', dirs)
  return setFolders(next, 'PathHint', [...folder.split('/').filter(Boolean), ...dirs])
}

const setFolders = (block, tag, dirs) => {
  const list = dirs.map((dir, i) => `<RelativePathElement Id="${i}" Dir="${encode(dir)}" />`).join('')
  return block.replace(new RegExp(`<${tag}>[\\s\\S]*?</${tag}>|<${tag} />`), () => `<${tag}>${list}</${tag}>`)
}

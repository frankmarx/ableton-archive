// Reading and editing the XML inside an .als file (which is just gzip).
// Works on the text directly: sets reach 100 MB unzipped, too big for a
// full XML parser, and edits must leave everything else byte for byte.

import { gunzip, gzip } from 'node:zlib'
import { promisify } from 'node:util'

const unzip = promisify(gunzip)
const zip = promisify(gzip)

export const openSet = async (bytes) => (await unzip(bytes)).toString('utf8')
export const closeSet = (xml) => zip(Buffer.from(xml, 'utf8'))

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

export const decode = (text) =>
  text.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (whole, hex, dec, name) => {
    if (hex) return String.fromCodePoint(parseInt(hex, 16))
    if (dec) return String.fromCodePoint(Number(dec))
    return ENTITIES[name] ?? whole
  })

export const encode = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// The Value of the first <tag Value="..."> in a block of XML, or ''.
export function valueOf(block, tag) {
  const match = block.match(new RegExp(`<${tag} Value="([^"]*)"`))
  return match ? decode(match[1]) : ''
}

// Where each track's take lanes sit: { start, end } around the whole
// element. Ableton nests a <TakeLanes> list inside a <TakeLanes> wrapper.
export function takeLaneRanges(xml) {
  const ranges = []
  const tag = /<(\/?)TakeLanes>/g
  let depth = 0
  let start = 0
  for (let match = tag.exec(xml); match; match = tag.exec(xml)) {
    if (!match[1]) {
      if (depth === 0) start = match.index
      depth += 1
    } else if (depth > 0) {
      depth -= 1
      if (depth === 0) ranges.push({ start, end: match.index + match[0].length })
    }
  }
  return ranges
}

// Every sample a set points to: where its <FileRef> is, and whether it's
// heard or only sits in a take lane.
export function sampleRefs(xml, lanes = takeLaneRanges(xml)) {
  const refs = []
  const open = /<SampleRef[ >]/g
  let lane = 0
  for (let match = open.exec(xml); match; match = open.exec(xml)) {
    const close = xml.indexOf('</SampleRef>', match.index)
    const start = xml.indexOf('<FileRef>', match.index)
    if (close < 0) break
    if (start < 0 || start > close) continue
    const end = xml.indexOf('</FileRef>', start) + '</FileRef>'.length
    while (lane < lanes.length && lanes[lane].end < start) lane += 1
    const inTakeLane = lane < lanes.length && lanes[lane].start < start
    refs.push({ start, end, heard: !inTakeLane, ...readFileRef(xml.slice(start, end)) })
    open.lastIndex = close
  }
  return refs
}

const folders = (block = '') => [...block.matchAll(/<RelativePathElement [^>]*Dir="([^"]*)"/g)].map((m) => decode(m[1]))

// Live 11 saves paths as text; Live 10 and older as a list of folders, with
// an empty name meaning "up one folder".
export function readFileRef(block) {
  const shared = { relativeType: Number(valueOf(block, 'RelativePathType')), pack: valueOf(block, 'LivePackName') }

  if (block.includes('<RelativePath Value=')) {
    const macPath = valueOf(block, 'Path')
    const relative = valueOf(block, 'RelativePath')
    return {
      ...shared,
      layout: 'new',
      path: macPath,
      relative,
      name: (macPath || relative).split('/').pop(),
      size: Number(valueOf(block, 'OriginalFileSize')) || 0,
      crc: Number(valueOf(block, 'OriginalCrc')) || 0,
    }
  }

  const name = valueOf(block, 'Name')
  const relative = folders(block.match(/<RelativePath>([\s\S]*?)<\/RelativePath>/)?.[1]).map((dir) => dir || '..')
  const hint = folders(block.match(/<PathHint>([\s\S]*?)<\/PathHint>/)?.[1])
  return {
    ...shared,
    layout: 'old',
    path: hint.length ? `/${[...hint, name].join('/')}` : '',
    relative: valueOf(block, 'HasRelativePath') === 'true' ? [...relative, name].join('/') : '',
    name,
    size: Number(valueOf(block, 'FileSize')) || 0,
    crc: Number(valueOf(block, 'Crc')) || 0,
  }
}

const ABLETON_CONTENT = /\/Ableton Live[^/]*\.app\/|\/ProgramData\/Ableton\/|\/Core Library\//i

// Sounds that ship with Ableton or a Pack: installed with Live, not copied.
export const isAbletonContent = (ref) => Boolean(ref.pack) || ref.relativeType === 5 || ref.relativeType === 7 || ABLETON_CONTENT.test(ref.path)

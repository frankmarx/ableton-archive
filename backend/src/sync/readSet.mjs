import { decode, isAbletonContent, openSet, sampleRefs, valueOf } from './setXml.mjs'

const FORMATS = { VstPluginInfo: 'VST', Vst3PluginInfo: 'VST3', AuPluginInfo: 'AU' }

function readTracks(xml) {
  const tracks = []
  for (const match of xml.matchAll(/<(Audio|Midi|Return|Group|Master|Main)Track[ >]/g)) {
    const at = xml.indexOf('<EffectiveName Value="', match.index)
    const name = at < 0 ? '' : decode(xml.slice(at + 22, xml.indexOf('"', at + 22)))
    tracks.push({ start: match.index, name: name || match[1] })
  }
  return tracks
}

// The track a position in the file belongs to.
function trackAt(tracks, position) {
  let name = ''
  for (const track of tracks) {
    if (track.start > position) break
    name = track.name
  }
  return name
}

function readPlugins(xml, tracks) {
  const plugins = new Map()
  const add = (name, format, position) => {
    if (!name) return
    const key = `${name}|${format}`
    if (!plugins.has(key)) plugins.set(key, { name, format, tracks: new Set() })
    plugins.get(key).tracks.add(trackAt(tracks, position))
  }

  for (const match of xml.matchAll(/<PluginDesc>\s*<(\w+)/g)) {
    const end = xml.indexOf('</PluginDesc>', match.index)
    // The preset inside holds other names and megabytes of settings.
    const block = xml.slice(match.index, end)
    const preset = block.indexOf('<Preset>')
    const afterPreset = block.lastIndexOf('</Preset>')
    const own = preset < 0 ? block : block.slice(0, preset) + block.slice(afterPreset)
    add(valueOf(own, match[1] === 'VstPluginInfo' ? 'PlugName' : 'Name'), FORMATS[match[1]] ?? 'Plugin', match.index)
  }

  for (const match of xml.matchAll(/<MxPatchRef[ >]/g)) {
    const block = xml.slice(match.index, xml.indexOf('</MxPatchRef>', match.index))
    const file = valueOf(block, 'Path') || valueOf(block, 'Name')
    add(file.split('/').pop().replace(/\.amxd$/i, ''), 'Max for Live', match.index)
  }

  return [...plugins.values()]
    .map((plugin) => ({ ...plugin, tracks: [...plugin.tracks] }))
    .sort((a, b) => a.name.localeCompare(b.name))
}

// What the app keeps about a set. Each sample appears once, marked heard if
// any clip outside the take lanes plays it.
export async function readSet(bytes) {
  const xml = await openSet(bytes)
  const samples = new Map()
  for (const { start: _start, end: _end, ...ref } of sampleRefs(xml)) {
    if (!ref.name) continue
    const key = `${ref.path}|${ref.relative}`
    const known = samples.get(key)
    if (known) known.heard ||= ref.heard
    else samples.set(key, { ...ref, ableton: isAbletonContent(ref) })
  }
  const tracks = readTracks(xml)
  const tempoAt = xml.indexOf('<Tempo>')
  const tempo = tempoAt < 0 ? 0 : Number(valueOf(xml.slice(tempoAt, tempoAt + 2000), 'Manual'))
  const summary = {
    live: xml.match(/<Ableton [^>]*Creator="Ableton Live ([^"]*)"/)?.[1] ?? '',
    tempo: Math.round(tempo * 100) / 100,
    tracks: tracks.map((track) => track.name).filter((name) => name !== 'Master' && name !== 'Main'),
    plugins: readPlugins(xml, tracks),
    samples: [...samples.values()],
  }
  // Every name above is a slice of the XML, and a slice keeps all of it in
  // memory. A round trip through JSON makes real copies, so it can be freed.
  return JSON.parse(JSON.stringify(summary))
}

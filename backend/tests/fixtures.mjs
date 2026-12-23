// Builds a small fake drive in a temp folder: real files, tiny sets, both
// Ableton layouts. Import this before anything from backend/src.

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { gzipSync } from 'node:zlib'

const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ableton-archive-')))
export const drive = path.join(root, 'drive')
export const mac = path.join(root, 'mac')
fs.mkdirSync(drive)

fs.writeFileSync(path.join(root, 'config.json'), JSON.stringify({ driveFolder: drive, macFolder: mac, dataDir: path.join(root, 'data'), keepFreeBytes: 0 }))
process.env.ARCHIVE_CONFIG = path.join(root, 'config.json')
process.on('exit', () => fs.rmSync(root, { recursive: true, force: true }))

const { crc16 } = await import('../src/lib/fingerprint.mjs')
const { encode } = await import('../src/sync/setXml.mjs')

export function put(relative, content = relative) {
  const file = path.join(drive, relative)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, content)
  return content
}

const details = (content) => ({ size: content.length, crc: crc16(Buffer.from(content).subarray(0, 16384)) })

export function newRef({ type = 3, relative = '', saved = '', content = '', pack = '' }) {
  const { size, crc } = details(content)
  return `<SampleRef><FileRef><RelativePathType Value="${type}" /><RelativePath Value="${encode(relative)}" /><Path Value="${encode(saved)}" /><Type Value="2" /><LivePackName Value="${pack}" /><LivePackId Value="" /><OriginalFileSize Value="${size}" /><OriginalCrc Value="${crc}" /></FileRef><LastModDate Value="1" /></SampleRef>`
}

const dirs = (list) => list.map((dir, i) => `<RelativePathElement Id="${i}" Dir="${encode(dir)}" />`).join('')

export function oldRef({ type = 3, relative = [], hint = [], name, content = '' }) {
  const { size, crc } = details(content)
  return `<SampleRef><FileRef><HasRelativePath Value="true" /><RelativePathType Value="${type}" /><RelativePath>${dirs(relative)}</RelativePath><Name Value="${encode(name)}" /><Type Value="1" /><Data>00</Data><RefersToFolder Value="false" /><SearchHint><PathHint>${dirs(hint)}</PathHint><FileSize Value="${size}" /><Crc Value="${crc}" /></SearchHint><LivePackName Value="" /><LivePackId Value="" /></FileRef></SampleRef>`
}

export function setXml({ heard = [], takes = [], plugin = '' }) {
  const lanes = takes.length ? `<TakeLanes><TakeLane Id="0">${takes.join('')}</TakeLane></TakeLanes>` : '<TakeLanes />'
  return `<?xml version="1.0"?><Ableton Creator="Ableton Live 11.3.43"><LiveSet><AudioTrack Id="1"><Name><EffectiveName Value="Kick &amp; Snare" /></Name>${heard.join('')}${plugin}<TakeLanes>${lanes}<AreTakeLanesFolded Value="true" /></TakeLanes></AudioTrack><MasterTrack><Name><EffectiveName Value="Master" /></Name><Tempo><Manual Value="81" /></Tempo></MasterTrack></LiveSet></Ableton>`
}

export function putSet(relative, parts) {
  const folder = path.dirname(relative)
  fs.mkdirSync(path.join(drive, folder, 'Ableton Project Info'), { recursive: true })
  put(relative, gzipSync(setXml(parts)))
}

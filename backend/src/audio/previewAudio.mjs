import fs from 'node:fs/promises'
import path from 'node:path'

const SECONDS = 30

// A short WAV of an AIFF file, since Chrome can't play AIFF. Reads the
// format, then flips the bytes of the first 30 seconds. Null when the file
// is compressed or isn't AIFF.
export async function aiffPreview(file) {
  const handle = await fs.open(file, 'r')
  try {
    const read = async (length, position) => {
      const { buffer, bytesRead } = await handle.read(Buffer.alloc(length), 0, length, position)
      return buffer.subarray(0, bytesRead)
    }
    const head = await read(12, 0)
    if (head.toString('latin1', 0, 4) !== 'FORM') return null

    let format
    let sound
    for (let at = 12; !(format && sound); ) {
      const chunk = await read(8, at)
      if (chunk.length < 8) return null
      const id = chunk.toString('latin1', 0, 4)
      const size = chunk.readUInt32BE(4)
      if (id === 'COMM') format = readFormat(await read(size, at + 8))
      if (id === 'SSND') sound = { start: at + 16, size: size - 8 }
      at += 8 + size + (size % 2)
    }
    if (!format) return null

    const frame = format.channels * format.bytes
    const length = Math.min(sound.size, frame * Math.round(format.rate) * SECONDS)
    const data = await read(length - (length % frame), sound.start)
    if (!format.littleEndian) flip(data, format.bytes)
    return Buffer.concat([wavHeader(format, data.length), data])
  } finally {
    await handle.close()
  }
}

function readFormat(chunk) {
  const compression = chunk.length >= 22 ? chunk.toString('latin1', 18, 22) : 'NONE'
  if (!['NONE', 'sowt', 'fl32', 'FL32'].includes(compression)) return null
  return {
    channels: chunk.readUInt16BE(0),
    bytes: Math.ceil(chunk.readUInt16BE(6) / 8),
    // The rate is an 80-bit float: exponent, then a 64-bit whole number.
    rate: Number(chunk.readBigUInt64BE(10)) * 2 ** ((chunk.readUInt16BE(8) & 0x7fff) - 16383 - 63),
    float: compression.toLowerCase() === 'fl32',
    littleEndian: compression === 'sowt',
  }
}

function flip(data, bytes) {
  for (let at = 0; at + bytes <= data.length; at += bytes) data.subarray(at, at + bytes).reverse()
}

function wavHeader({ channels, bytes, rate, float }, length) {
  const header = Buffer.alloc(44)
  header.write('RIFF', 0)
  header.writeUInt32LE(36 + length, 4)
  header.write('WAVEfmt ', 8)
  header.writeUInt32LE(16, 16)
  header.writeUInt16LE(float ? 3 : 1, 20)
  header.writeUInt16LE(channels, 22)
  header.writeUInt32LE(Math.round(rate), 24)
  header.writeUInt32LE(Math.round(rate) * channels * bytes, 28)
  header.writeUInt16LE(channels * bytes, 32)
  header.writeUInt16LE(bytes * 8, 34)
  header.write('data', 36)
  header.writeUInt32LE(length, 40)
  return header
}

const TYPES = { '.wav': 'audio/wav', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.flac': 'audio/flac', '.ogg': 'audio/ogg' }

export async function previewAudio(file) {
  const ext = path.extname(file).toLowerCase()
  if (ext.startsWith('.aif')) return { type: 'audio/wav', body: await aiffPreview(file) }
  return TYPES[ext] ? { type: TYPES[ext], body: await fs.readFile(file) } : { body: null }
}

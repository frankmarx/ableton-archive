// Telling samples apart. Ableton saves a checksum of each sample's first
// 16 KB in the set (OriginalCrc): CRC-16, polynomial 0x8005, starting at 0.

import fs from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { createHash } from 'node:crypto'

const HEAD = 16384

const TABLE = Array.from({ length: 256 }, (_, i) => {
  let crc = i << 8
  for (let bit = 0; bit < 8; bit += 1) crc = crc & 0x8000 ? ((crc << 1) ^ 0x8005) & 0xffff : (crc << 1) & 0xffff
  return crc
})

export function crc16(bytes) {
  let crc = 0
  for (const byte of bytes) crc = ((crc << 8) & 0xffff) ^ TABLE[(crc >> 8) ^ byte]
  return crc
}

export async function abletonCrc(file) {
  const handle = await fs.open(file, 'r')
  try {
    const { buffer, bytesRead } = await handle.read(Buffer.alloc(HEAD), 0, HEAD, 0)
    return crc16(buffer.subarray(0, bytesRead))
  } finally {
    await handle.close()
  }
}

// The whole file's hash, only needed when two samples look alike.
export async function contentHash(file) {
  const hash = createHash('sha1')
  for await (const chunk of createReadStream(file, { highWaterMark: 1 << 20 })) hash.update(chunk)
  return hash.digest('hex')
}

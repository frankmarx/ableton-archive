import fs from 'node:fs/promises'

// The same report the app shows, saved in the project as a text file.
export async function writeReport(file, way, result) {
  const sending = way.id === 'send'
  const place = sending ? 'Mac' : 'drive'
  const lines = [
    `${result.name}, ${sending ? 'sent to the drive' : 'loaded'} ${new Date().toLocaleString('en-US')}`,
    // lib/notes.mjs reads these back, so keep the wording the same there.
    `From the ${place}: ${result.from}`,
    ...(sending && result.onlySet ? [`Only this set: ${result.onlySet}`] : []),
    ...(sending && result.newName ? [`New name: ${result.newName}`] : []),
    ...(result.origin ? [`Cloned from: ${result.origin.folder}`, `Original archived: ${result.origin.archived ? 'yes' : 'no'}`] : []),
    '',
    `Sets: ${result.sets.map((set) => (set.name === set.original ? set.name : `${set.name} (${set.original} on the ${place})`)).join(', ')}`,
    `Samples: ${result.samples} (${result.added} brought in from outside the project)`,
    `Old takes cleared from this copy: ${result.takesLeftOut}`,
    `Unused audio left on the ${place}: ${result.leftOut.files} files`,
  ]
  if (result.missing.length) {
    lines.push('', 'MISSING')
    for (const sample of result.missing) {
      lines.push(`- ${sample.name}`, `  last seen at ${sample.lastSeen}`, ...sample.possible.map((other) => `  same name, different size: ${other}`))
    }
  }
  if (result.review.length) {
    lines.push('', 'NEEDS REVIEW')
    for (const sample of result.review) {
      lines.push(`- ${sample.name}`, `  using ${sample.used.to} (from ${sample.used.from})`, ...sample.others.map((other) => `  or ${other.to} (from ${other.from})`))
    }
  }
  if (result.plugins.length) {
    lines.push('', 'PLUGINS', ...result.plugins.map((plugin) => `- ${plugin.name} (${plugin.format}): ${plugin.tracks.join(', ')}`))
  }
  await fs.writeFile(file, `${lines.join('\n')}\n`)
}

import fs from 'node:fs/promises'

// The same report the app shows, saved in the project as a text file.
export async function writeReport(file, result) {
  const lines = [
    `${result.name}, loaded ${new Date().toLocaleString('en-US')}`,
    `From the drive: ${result.from}`,
    '',
    `Sets: ${result.sets.map((set) => (set.name === set.original ? set.name : `${set.name} (${set.original} on the drive)`)).join(', ')}`,
    `Samples: ${result.samples} (${result.added} brought in from outside the project)`,
    `Old takes cleared from this copy: ${result.takesLeftOut}`,
    `Unused audio left on the drive: ${result.leftOut.files} files`,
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

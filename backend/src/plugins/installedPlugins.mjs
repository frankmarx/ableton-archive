import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const plain = (name) => name.toLowerCase().replace(/[^a-z0-9]/g, '')

// Marks plugins whose name matches something in the Mac's plugin folders.
// No match isn't proof it's gone: Waves, for one, hides all of its plugins
// inside a single "WaveShell" file.
export async function markInstalled(plugins) {
  const names = []
  for (const home of ['/', os.homedir()]) {
    for (const folder of ['VST', 'VST3', 'Components']) {
      const entries = await fs.readdir(path.join(home, 'Library/Audio/Plug-Ins', folder), { recursive: true }).catch(() => [])
      for (const entry of entries) {
        if (/\.(vst|vst3|component)$/i.test(entry)) names.push(plain(path.parse(entry).name))
      }
    }
  }
  const matches = (name) =>
    names.some((file) => file === name || (Math.min(file.length, name.length) >= 5 && (file.startsWith(name) || name.startsWith(file))))
  return plugins.map((plugin) => ({ ...plugin, installed: matches(plain(plugin.name)) }))
}

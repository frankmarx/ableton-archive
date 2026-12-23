import { isArchived, unmarked } from '../lib/archivedName.mjs'
import { nameKey } from '../lib/paths.mjs'
import { getArchive } from './archive.mjs'

// The original a copy's note names, and whether it's archived now. Archiving
// renames the folder, so it's looked up by its name from before. null = no
// note, so it was probably made on this Mac.
export async function findOrigin(folder) {
  if (!folder) return null
  const key = nameKey(unmarked(folder))
  const now = (await getArchive())?.projects.find((project) => nameKey(unmarked(project.folder)) === key)
  return { folder: unmarked(folder), archived: isArchived(now?.folder ?? folder) }
}

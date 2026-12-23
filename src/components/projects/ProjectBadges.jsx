import { useDirection } from '../../hooks/useDirection.js'
import { BACKUP } from '../../utils/backup.js'
import { count } from '../../utils/format.js'

// "6 sets inside", archived, nesting, and for the Mac's projects, whether
// they're backed up. On the drive these are how songs get lost, so they're
// always shown. In a list of the Mac's projects (`brief`), only the backup is,
// and the project's page has the rest.
function ProjectBadges({ project, brief = false }) {
  const short = useDirection().id === 'send' && brief
  const backup = BACKUP[project.backup]
  const backupBadge = backup && (
    <span className={`project__badge project__badge--${backup.tone}`}>{(short && backup.card) || backup.label}</span>
  )
  if (short) return backupBadge

  return (
    <>
      {project.sets.length > 1 && <span className="project__badge">{count(project.sets.length, 'set')} inside</span>}
      {project.archived && <span className="project__badge">Archived</span>}
      {backupBadge}
      {project.origin?.archived && <span className="project__badge">Original archived</span>}
      {project.within && <span className="project__badge project__badge--nested">Nested in {project.within}</span>}
    </>
  )
}

export default ProjectBadges

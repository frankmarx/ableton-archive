import { BACKUP, backupState } from '../../utils/backup.js'
import { count } from '../../utils/format.js'

// "6 sets inside", archived, nesting, and for the Mac's projects, whether
// they're backed up. On a project's card, row and page. These are how songs get
// lost, so they're always shown.
function ProjectBadges({ project }) {
  const backup = BACKUP[backupState(project)]

  return (
    <>
      {project.sets.length > 1 && <span className="project__badge">{count(project.sets.length, 'set')} inside</span>}
      {project.archived && <span className="project__badge">Archived</span>}
      {backup && <span className={`project__badge project__badge--${backup.tone}`}>{backup.label}</span>}
      {project.origin?.archived && <span className="project__badge">Original archived</span>}
      {project.within && <span className="project__badge project__badge--nested">Nested in {project.within}</span>}
    </>
  )
}

export default ProjectBadges

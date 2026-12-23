import { count } from '../../utils/format.js'

// "6 sets inside", archived and nesting, on a project's card, row and page. These are
// how songs get lost, so they're always shown.
function ProjectBadges({ project }) {
  return (
    <>
      {project.sets.length > 1 && <span className="project__badge">{count(project.sets.length, 'set')} inside</span>}
      {project.archived && <span className="project__badge">Archived</span>}
      {project.within && <span className="project__badge project__badge--nested">Nested in {project.within}</span>}
    </>
  )
}

export default ProjectBadges

import ProjectBadges from './ProjectBadges.jsx'
import { useDirection } from '../../hooks/useDirection.js'
import { fileSize, formatDate } from '../../utils/format.js'

// A project. Opens its page, where the path and sets are. When a search
// matched a set inside, says which.
function ProjectCard({ project, hits, onOpen }) {
  const onDrive = useDirection().id === 'load'
  const found = hits ? project.sets.filter((set) => hits.has(set.id)).map((set) => set.name) : []

  return (
    <button type="button" className="card" onClick={() => onOpen(project.id)}>
      <span className="card__title">
        <span className="card__name">{project.name}</span>
        <ProjectBadges project={project} brief />
      </span>
      {found.length > 0 && <span className="card__found">Found in {found.join(', ')}</span>}
      <span className="card__facts">
        <span>
          {/* The badge already gives the count when there's more than one. */}
          {onDrive && project.sets.length === 1 && '1 set, '}
          {formatDate(project.modified)}
        </span>
        <span className="card__size">{fileSize(project.size)}</span>
      </span>
    </button>
  )
}

export default ProjectCard

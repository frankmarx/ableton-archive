import LoadProjectButton from './LoadProjectButton.jsx'
import ProjectBadges from './ProjectBadges.jsx'
import SetRow from './SetRow.jsx'
import { fileSize, formatDate } from '../../utils/format.js'

// One project folder in the list of all projects. Unfolds to its sets.
function ProjectRow({ project, hits, open, onToggle, onLoad }) {
  const parent = project.folder.split('/').slice(0, -1).join('/')

  return (
    <li className="project">
      <button type="button" className="project__toggle" aria-expanded={open} onClick={onToggle}>
        <span className="project__arrow" aria-hidden="true">
          {open ? '▾' : '▸'}
        </span>
        <span className="project__main">
          <span className="project__title">
            <span className="project__name">{project.name}</span>
            <ProjectBadges project={project} brief={!open} />
          </span>
          <span className="project__folder">{parent}</span>
        </span>
        <span className="project__date">{formatDate(project.modified)}</span>
        <span className="project__size">{fileSize(project.size)}</span>
      </button>
      {open && (
        <ul className="project__sets">
          {project.sets.length > 1 && (
            <li className="project__whole">
              <LoadProjectButton project={project} onLoad={onLoad} />
            </li>
          )}
          {project.sets.map((set) => (
            <SetRow key={set.id} project={project} set={set} hit={Boolean(hits?.has(set.id))} onLoad={onLoad} />
          ))}
        </ul>
      )}
    </li>
  )
}

export default ProjectRow

import ArchiveButton from './ArchiveButton.jsx'
import CardGrid from './CardGrid.jsx'
import LoadProjectButton from './LoadProjectButton.jsx'
import PathBar from './PathBar.jsx'
import ProjectBadges from './ProjectBadges.jsx'
import SetCard from './SetCard.jsx'
import { useDirection } from '../../hooks/useDirection.js'
import { nestedIn } from '../../utils/directories.js'
import { count, fileSize } from '../../utils/format.js'
import './ProjectView.css'

// One project's page: its path, buttons for the whole project, then every set
// in it as a card, then any projects nested inside its folder.
//   facts      more about the project, under its size
//   children   shown above the sets
//   onArchive  only for the drive's projects
function ProjectView({ project, projects, root, back, onBack, onOpenFolder, onOpenProject, onLoad, onArchive, facts, children }) {
  const { here } = useDirection()
  const nested = nestedIn(projects, project)

  return (
    <>
      <div className="project-view__head">
        <button type="button" className="btn-text project-view__back" onClick={onBack}>
          Back to {back}
        </button>
        <div className="project-view__title">
          <h1>{project.name}</h1>
          <ProjectBadges project={project} />
        </div>
        <PathBar root={root} path={project.folder} onOpen={onOpenFolder} />
        <p className="project-view__facts">
          {count(project.sets.length, 'set')}, {fileSize(project.size)} {here}
        </p>
        {facts}
        <div className="project-view__actions">
          <LoadProjectButton project={project} onLoad={onLoad} />
          {onArchive && <ArchiveButton project={project} onArchive={onArchive} />}
        </div>
      </div>
      {children}
      <ul className="card-grid">
        {project.sets.map((set) => (
          <li key={set.id}>
            <SetCard project={project} set={set} onLoad={onLoad} />
          </li>
        ))}
      </ul>
      {nested.length > 0 && (
        <section className="project-view__nested">
          <h2>Projects nested inside</h2>
          <CardGrid found={nested.map((entry) => ({ project: entry, hits: null }))} onOpenProject={onOpenProject} />
        </section>
      )}
    </>
  )
}

export default ProjectView

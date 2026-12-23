import DirectoryRow from './DirectoryRow.jsx'
import ProjectBadges from './ProjectBadges.jsx'
import { fileSize, formatDate } from '../../utils/format.js'
import './projects.css'

// One directory's contents as rows. The path is at the top of the page, so
// rows leave it out, and a project opens its page instead of unfolding.
function FolderRows({ directories, found, onOpenFolder, onOpenProject }) {
  return (
    <ul className="project-list">
      {directories.map((directory) => (
        <DirectoryRow key={directory.path} directory={directory} onOpen={onOpenFolder} />
      ))}
      {found.map(({ project, hits }) => (
        <li key={project.id} className="project">
          <button type="button" className="project__toggle" onClick={() => onOpenProject(project.id)}>
            <span className="project__arrow" aria-hidden="true">
              ▸
            </span>
            <span className="project__main">
              <span className="project__title">
                <span className="project__name">{project.name}</span>
                <ProjectBadges project={project} brief />
              </span>
              {hits && (
                <span className="project__folder">
                  Found in {project.sets.filter((set) => hits.has(set.id)).map((set) => set.name).join(', ')}
                </span>
              )}
            </span>
            <span className="project__date">{formatDate(project.modified)}</span>
            <span className="project__size">{fileSize(project.size)}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

export default FolderRows

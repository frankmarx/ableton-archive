import DirectoryCard from './DirectoryCard.jsx'
import ProjectCard from './ProjectCard.jsx'
import './projects.css'
import './cards.css'

// Directories first, then projects, all as cards.
function CardGrid({ directories = [], found, onOpenFolder, onOpenProject }) {
  return (
    <ul className="card-grid">
      {directories.map((directory) => (
        <li key={directory.path}>
          <DirectoryCard directory={directory} onOpen={onOpenFolder} />
        </li>
      ))}
      {found.map(({ project, hits }) => (
        <li key={project.id}>
          <ProjectCard project={project} hits={hits} onOpen={onOpenProject} />
        </li>
      ))}
    </ul>
  )
}

export default CardGrid

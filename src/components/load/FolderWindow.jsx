import { FoldersIcon, ProjectsIcon } from '../projects/ViewIcons.jsx'
import { contentsOf } from '../../utils/saveAddress.js'

// What's in the folder the address bar points at. Folders open; projects are
// only shown, since nothing can be saved inside one.
function FolderWindow({ folders, at, layout, onOpen }) {
  const contents = contentsOf(folders, at)

  if (contents.length === 0) return <p className="folder-window folder-window--empty">Nothing in here yet.</p>

  return (
    <ul className={`folder-window folder-window--${layout}`}>
      {contents.map(({ path, project }) => (
        <li key={path}>
          <button type="button" className="folder-window__item" disabled={project} title={path.split('/').pop()} onClick={() => onOpen(path)}>
            {project ? <ProjectsIcon /> : <FoldersIcon />}
            <span>{path.split('/').pop()}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

export default FolderWindow

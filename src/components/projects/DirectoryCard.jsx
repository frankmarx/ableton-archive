import FolderIcon from './FolderIcon.jsx'
import { directoryCounts } from '../../utils/directories.js'
import { fileSize } from '../../utils/format.js'

// A directory with projects somewhere inside. Opens to show them.
function DirectoryCard({ directory, onOpen }) {
  return (
    <button type="button" className="card card--directory" onClick={() => onOpen(directory.path)}>
      <span className="card__title">
        <FolderIcon />
        <span className="card__name">{directory.name}</span>
      </span>
      <span className="card__facts">
        <span>{directoryCounts(directory)}</span>
        <span className="card__size">{fileSize(directory.size)}</span>
      </span>
    </button>
  )
}

export default DirectoryCard

import FolderIcon from './FolderIcon.jsx'
import { directoryCounts } from '../../utils/directories.js'
import { fileSize, formatDate } from '../../utils/format.js'

// A directory as a row, lined up with the project rows under it.
function DirectoryRow({ directory, onOpen }) {
  return (
    <li className="project">
      <button type="button" className="project__toggle" onClick={() => onOpen(directory.path)}>
        <FolderIcon />
        <span className="project__main">
          <span className="project__title">
            <span className="project__name">{directory.name}</span>
            <span className="project__badge">{directoryCounts(directory)}</span>
          </span>
        </span>
        <span className="project__date">{formatDate(directory.modified)}</span>
        <span className="project__size">{fileSize(directory.size)}</span>
      </button>
    </li>
  )
}

export default DirectoryRow

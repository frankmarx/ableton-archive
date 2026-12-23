import ArchiveOriginal from './ArchiveOriginal.jsx'
import MissingSamples from './MissingSamples.jsx'
import ReviewSamples from './ReviewSamples.jsx'
import { useDirection } from '../../hooks/useDirection.js'
import { useAsyncAction } from '../../hooks/useAsyncAction.js'
import { openInAbleton, showInFinder } from '../../services/archive.js'
import { count, fileSize } from '../../utils/format.js'

// null = clearing out old ones failed. The update itself is fine.
function olderNews(removed) {
  if (removed === null) return "Some old versions couldn't be deleted. You can do that in Finder."
  return removed ? `${count(removed, 'older version')} deleted, as set in settings.json.` : 'Nothing was deleted.'
}

// After copying: what came over, what needs attention, and the way into
// Ableton. The same report is saved in the project as a text file. A copy on
// the drive isn't opened from here: it's the backup, not the one to work on.
function LoadReport({ project, result, onArchive, onClose }) {
  const { busy, error, run } = useAsyncAction()
  const loading = useDirection().id === 'load'
  const complete = result.missing.length === 0

  return (
    <>
      <p className="modal-panel__text">
        {fileSize(result.size)} copied, with {count(result.samples, 'sample')} linked to the new folder.
        {complete ? ' Nothing the song plays is missing.' : ' Everything else is ready, but some samples are missing.'}
      </p>
      <p className="load__folder">{result.folder}</p>
      {result.older && <p className="modal-panel__text">The version that was there is now in {result.older}. {olderNews(result.olderRemoved)}</p>}
      <MissingSamples samples={result.missing} />
      <ReviewSamples folder={result.folder} samples={result.review} />
      {error && (
        <p className="load__error" role="alert">
          {error}
        </p>
      )}
      <div className="modal-panel__actions">
        {loading &&
          result.sets.map((set, i) => (
            <button
              key={set.file}
              type="button"
              className={i === 0 ? 'btn btn-primary' : 'btn btn-secondary'}
              disabled={busy}
              onClick={() => run(() => openInAbleton(set.file))}
            >
              {result.sets.length > 1 ? `Open ${set.name}` : 'Open in Ableton'}
            </button>
          ))}
        <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => run(() => showInFinder(result.folder))}>
          Show in Finder
        </button>
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Done
        </button>
      </div>
      {loading && <ArchiveOriginal project={project} loaded={result.sets.length} onArchive={onArchive} />}
    </>
  )
}

export default LoadReport

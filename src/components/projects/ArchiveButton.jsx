import { useAsyncAction } from '../../hooks/useAsyncAction.js'

// Hides a project from the list, or puts it back. It stays on the drive;
// only its folder's name changes.
//   onArchive(project, archived)
function ArchiveButton({ project, label = 'Archive', onArchive }) {
  const { busy, error, run } = useAsyncAction()

  return (
    <>
      <button
        type="button"
        className="btn btn-secondary btn--small"
        disabled={busy}
        title={`Renames the folder on the drive ${project.archived ? 'back' : 'to end in (archived)'}`}
        onClick={() => run(() => onArchive(project, !project.archived))}
      >
        {project.archived ? 'Put back in the list' : label}
      </button>
      {error && (
        <p className="load__error" role="alert">
          {error}
        </p>
      )}
    </>
  )
}

export default ArchiveButton

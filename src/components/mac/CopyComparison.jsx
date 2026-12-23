import SetChanges from './SetChanges.jsx'
import Notice from '../layout/Notice.jsx'
import { useComparison } from '../../hooks/useComparison.js'
import { newerOnDrive } from '../../utils/comparison.js'
import { count } from '../../utils/format.js'
import './mac.css'

// One cleaned copy on the drive next to the project on the Mac: what's
// different, and the button that updates the drive.
//   list  the Mac's list, so a new one means checking again
function CopyComparison({ project, copy, list, onUpdate }) {
  const { comparison, error } = useComparison(project.id, copy.folder, list)
  const newer = comparison ? newerOnDrive(comparison) : []
  const title = copy.set ? `${copy.set}, on the drive` : 'On the drive'

  const fileList = (label, files) =>
    files.length > 0 && (
      <details className="copy__files">
        <summary>
          {count(files.length, 'file')} {label}
        </summary>
        <ul>
          {files.map((file) => (
            <li key={file}>{file}</li>
          ))}
        </ul>
      </details>
    )

  return (
    <section className="copy" aria-label={title}>
      <h2 className="copy__title">{title}</h2>
      <p className="copy__path">
        {copy.folder}
        {copy.archived && ' (archived)'}
      </p>
      {error && (
        <p className="load__error" role="alert">
          {error}
        </p>
      )}
      {!comparison && !error && <p className="copy__text">Comparing with the drive</p>}
      {comparison?.same && (
        <p className="copy__text">
          {copy.changed ? 'Saved again since it was sent, but nothing in it is different.' : 'Backed up. The drive has the same version as your Mac.'}
        </p>
      )}
      {comparison && !comparison.same && (
        <>
          {newer.length > 0 && (
            <Notice tone="warning" title="The drive has a newer save">
              {newer.join(', ')} was saved later on the drive than on your Mac. Updating puts the older one in its place.
            </Notice>
          )}
          <ul className="copy__changes">
            {comparison.sets.changed.map((set) => (
              <SetChanges key={set.name} set={set} />
            ))}
            {comparison.sets.added.map((name) => (
              <li key={name}>
                <strong>{name}</strong> is only on your Mac
              </li>
            ))}
            {comparison.sets.removed.map((name) => (
              <li key={name}>
                <strong>{name}</strong> is only on the drive
              </li>
            ))}
          </ul>
          {fileList('only on your Mac', comparison.files.added)}
          {fileList('different on your Mac', comparison.files.changed)}
          {fileList('only on the drive', comparison.files.removed)}
        </>
      )}
      {comparison && (!comparison.same || copy.changed) && (
        <button type="button" className="btn btn-primary btn--small" onClick={() => onUpdate(project, copy)}>
          Update the drive's version
        </button>
      )}
    </section>
  )
}

export default CopyComparison

import { useState } from 'react'
import { useAsyncAction } from '../../hooks/useAsyncAction.js'
import { saveDriveFolder } from '../../services/archive.js'

// Which drive folder is synced, with a small form to change it.
function DriveFolder({ folder, onChanged }) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(folder)
  const { busy, error, run } = useAsyncAction()

  if (!editing) {
    return (
      <p className="drive-folder">
        Drive folder: {folder}{' '}
        <button
          type="button"
          className="btn-text"
          onClick={() => {
            setValue(folder)
            setEditing(true)
          }}
        >
          Change
        </button>
      </p>
    )
  }

  function save(event) {
    event.preventDefault()
    run(async () => {
      await saveDriveFolder(value)
      await onChanged()
      setEditing(false)
    })
  }

  return (
    <form className="drive-folder-form" onSubmit={save}>
      <div className="field">
        <label className="field__label" htmlFor="drive-folder">
          Drive folder
        </label>
        <input id="drive-folder" className="field-input" value={value} onChange={(event) => setValue(event.target.value)} />
      </div>
      {error && <p className="drive-folder__error">{error}</p>}
      <div className="drive-folder-form__actions">
        <button type="submit" className="btn btn-primary btn--small" disabled={busy}>
          Save folder
        </button>
        <button type="button" className="btn btn-secondary btn--small" onClick={() => setEditing(false)}>
          Cancel
        </button>
      </div>
    </form>
  )
}

export default DriveFolder

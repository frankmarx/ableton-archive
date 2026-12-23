import { useId, useState } from 'react'
import { useAsyncAction } from '../../hooks/useAsyncAction.js'
import './drive.css'

// Which folder is used for something, with a small form to change it.
//   hint          what it's for, shown while it's being picked
//   onSave(path)  throws with a message if it won't do
function FolderSetting({ label, folder, hint, placeholder, onSave }) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(folder)
  const { busy, error, setError, run } = useAsyncAction()
  const id = useId()

  if (!editing) {
    return (
      <p className="drive-folder">
        {label}: {folder || 'not picked yet'}{' '}
        <button
          type="button"
          className="btn-text"
          onClick={() => {
            setValue(folder)
            setError('')
            setEditing(true)
          }}
        >
          {folder ? 'Change' : 'Pick a folder'}
        </button>
      </p>
    )
  }

  function save(event) {
    event.preventDefault()
    run(async () => {
      await onSave(value)
      setEditing(false)
    })
  }

  return (
    <form className="drive-folder-form" onSubmit={save}>
      <div className="field">
        <label className="field__label" htmlFor={id}>
          {label}
        </label>
        <input id={id} className="field-input" autoFocus placeholder={placeholder} value={value} onChange={(event) => setValue(event.target.value)} />
      </div>
      {hint && <p className="drive-folder">{hint}</p>}
      {error && (
        <p className="drive-folder__error" role="alert">
          {error}
        </p>
      )}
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

export default FolderSetting

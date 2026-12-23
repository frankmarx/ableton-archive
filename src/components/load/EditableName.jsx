import { useState } from 'react'

// A name that looks like plain text until you click it, then can be typed
// over. Enter or clicking away keeps it, Escape doesn't, and clearing it
// goes back to the original.
function EditableName({ name, original, onChange }) {
  const [draft, setDraft] = useState(null)

  function keep() {
    if (draft === null) return
    const next = draft.trim()
    onChange(next === original ? '' : next)
    setDraft(null)
  }

  function onKeyDown(event) {
    if (event.key === 'Enter') keep()
    if (event.key === 'Escape') {
      // Not the modal's Escape too.
      event.stopPropagation()
      setDraft(null)
    }
  }

  if (draft === null) {
    return (
      <button type="button" className="editable-name" aria-label={`${name}, click to edit name`} onClick={() => setDraft(name)}>
        {name}
        <span className="editable-name__tip" aria-hidden="true">
          Click to edit name
        </span>
      </button>
    )
  }

  return (
    <input
      className="editable-name__input"
      aria-label="Name"
      autoFocus
      autoComplete="off"
      spellCheck={false}
      placeholder={original}
      value={draft}
      onFocus={(event) => event.target.select()}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={keep}
      onKeyDown={onKeyDown}
    />
  )
}

export default EditableName

import { useEffect, useId, useRef } from 'react'
import './Modal.css'

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])'

// Base dialog for every modal in the app. Escape or a click on the dimmed
// backdrop calls onClose. Focus moves into the panel on open, Tab stays
// inside it, and focus goes back to where it was on close. Page scroll is
// locked while open. `wide` gives lists more room.
function Modal({ title, wide = false, onClose, children }) {
  const panelRef = useRef(null)
  const titleId = useId()
  // Kept in a ref so a new onClose each render doesn't re-run the effect
  // (which would move focus back to the first button).
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    const previous = document.activeElement
    const panel = panelRef.current
    panel.querySelector(FOCUSABLE)?.focus()

    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'

    function onKey(event) {
      if (event.key === 'Escape') {
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const items = [...panel.querySelectorAll(FOCUSABLE)]
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      previous?.focus?.()
    }
  }, [])

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onCloseRef.current()
      }}
    >
      <div className={wide ? 'modal-panel modal-panel--wide' : 'modal-panel'} ref={panelRef}>
        <h2 id={titleId} className="modal-panel__title">
          {title}
        </h2>
        {children}
      </div>
    </div>
  )
}

export default Modal

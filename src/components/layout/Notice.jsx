// Inline notification banner: an icon, a bold title and a line of text.
// tone "warning" (amber, bell) asks the user to do something; tone "info"
// (accent blue, info circle) just tells them something.
import './Notice.css'

const ICONS = {
  warning: (
    <>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 16v-5" />
      <path d="M12 8h.01" />
    </>
  ),
}

function Notice({ tone = 'info', title, children }) {
  return (
    <div className={`notice notice--${tone}`} role="status">
      <span className="notice__icon" aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {ICONS[tone]}
        </svg>
      </span>
      <div className="notice__body">
        <p className="notice__title">{title}</p>
        <p className="notice__text">{children}</p>
      </div>
    </div>
  )
}

export default Notice

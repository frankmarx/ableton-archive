// The view buttons' icons: one outline style, drawn in the text color.
function Icon({ children }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

export const CardsIcon = () => (
  <Icon>
    <rect x="3.5" y="3.5" width="7" height="7" rx="1.8" />
    <rect x="13.5" y="3.5" width="7" height="7" rx="1.8" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="1.8" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="1.8" />
  </Icon>
)

export const ListIcon = () => (
  <Icon>
    <path d="M9 5.5h12M9 12h12M9 18.5h12" />
    <path d="M3.8 5.5h.01M3.8 12h.01M3.8 18.5h.01" strokeWidth="3" />
  </Icon>
)

export const FoldersIcon = () => (
  <Icon>
    <path d="M3 7a2 2 0 0 1 2-2h4.2a2 2 0 0 1 1.4.6L12 7h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
  </Icon>
)

export const ProjectsIcon = () => (
  <Icon>
    <path d="M9 17.5V6l11-2.5v11.5" />
    <circle cx="6.3" cy="17.5" r="2.7" />
    <circle cx="17.3" cy="15" r="2.7" />
  </Icon>
)

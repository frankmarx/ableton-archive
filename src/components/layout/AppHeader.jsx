import Brand from './Brand.jsx'
import './AppHeader.css'

// Sticky header: the wordmark, then whatever the page puts on the right.
function AppHeader({ children }) {
  return (
    <header className="app-header">
      <Brand />
      <div className="app-header__end">{children}</div>
    </header>
  )
}

export default AppHeader

import SwirlSpinner from './SwirlSpinner.jsx'
import './Loading.css'

// A centered swirl spinner for anything the visitor waits on. `label` is
// what screen readers announce (e.g. "Loading your plan"). `fill` centers
// it in the screen below the header, for a page with nothing else on it yet.
function Loading({ label = 'Loading', fill = false }) {
  return (
    <div className={fill ? 'loading loading--fill' : 'loading'} role="status" aria-label={label}>
      <SwirlSpinner />
    </div>
  )
}

export default Loading

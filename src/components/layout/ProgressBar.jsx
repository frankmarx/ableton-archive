import './ProgressBar.css'

// What a long task is doing. Until the total is known the bar is full and
// dim instead of guessing.
function ProgressBar({ message, done, total }) {
  return (
    <div className="progress">
      <p className="progress__message" role="status">
        {message}
      </p>
      <progress
        className={total ? 'progress__bar' : 'progress__bar progress__bar--waiting'}
        value={total ? done : 1}
        max={total || 1}
        aria-label="Progress"
      />
    </div>
  )
}

export default ProgressBar

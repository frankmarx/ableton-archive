import { useState } from 'react'
import PlayButton from './PlayButton.jsx'

// Samples where the right file wasn't certain. Each lookalike came along in
// "Samples/Needs Review", so they can be compared here and swapped in Ableton.
function ReviewSamples({ folder, samples }) {
  const [playing, setPlaying] = useState('')
  if (samples.length === 0) return null

  const option = (label, { from, to }) => {
    const file = `${folder}/${to}`
    return (
      <li key={to} className="review__option">
        <PlayButton file={file} label={`${label}: ${to.split('/').pop()}`} playing={playing === file} onPlaying={setPlaying} />
        <div className="review__text">
          <p>
            <span className="review__label">{label}</span> {to}
          </p>
          <p className="sample-list__path">From {from}</p>
        </div>
      </li>
    )
  }

  return (
    <section className="review">
      <h3 className="review__title">Samples to review</h3>
      <ul className="sample-list">
        {samples.map((sample) => (
          <li key={sample.used.to}>
            <p className="sample-list__name">{sample.name}</p>
            <p className="sample-list__path">
              {sample.reason === 'different'
                ? 'More than one file on the drive has this name and size. If the one in use sounds wrong, swap in an alternate from Samples/Needs Review.'
                : "The name matches, but this may not be the exact recording. Check that it sounds right."}
            </p>
            <ul className="review__options">
              {option('In use', sample.used)}
              {sample.others.map((other) => option('Alternate', other))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default ReviewSamples

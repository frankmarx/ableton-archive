import { count } from '../../utils/format.js'

// Samples the set plays that aren't on the drive or the Mac, with where
// Ableton last saw each one.
function MissingSamples({ samples }) {
  if (samples.length === 0) return null

  return (
    <details className="load__details load__details--missing">
      <summary>{count(samples.length, 'sample')} couldn't be found</summary>
      <ul className="sample-list">
        {samples.map((sample) => (
          <li key={sample.lastSeen}>
            <p className="sample-list__name">{sample.name}</p>
            <p className="sample-list__path">Last seen at {sample.lastSeen}</p>
            {sample.possible.map((path) => (
              <p key={path} className="sample-list__path">
                Same name, different size: {path}
              </p>
            ))}
          </li>
        ))}
      </ul>
    </details>
  )
}

export default MissingSamples

import { describeSet, savedDates } from '../../utils/comparison.js'

// One set that's different on the Mac: when each was saved, and what changed.
function SetChanges({ set }) {
  return (
    <li>
      <strong>{set.name}</strong> is different
      <p className="copy__text">{savedDates(set)}</p>
      <ul className="copy__details">
        {describeSet(set).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </li>
  )
}

export default SetChanges

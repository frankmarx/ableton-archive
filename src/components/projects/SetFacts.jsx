import { count, fileSize, formatDate } from '../../utils/format.js'

// The line of facts under a set's name, on its card and its row.
function SetFacts({ set }) {
  return (
    <p className="set__facts">
      <span>{formatDate(set.modified)}</span>
      {set.tempo > 0 && <span>{set.tempo} BPM</span>}
      <span>{count(set.tracks.length, 'track')}</span>
      <span>{fileSize(set.playedSize ?? set.size)}</span>
      {set.missing > 0 && <span className="set__missing">{count(set.missing, 'missing sample')}</span>}
    </p>
  )
}

export default SetFacts

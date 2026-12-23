import MissingSamples from './MissingSamples.jsx'
import Notice from '../layout/Notice.jsx'
import PluginTable from '../projects/PluginTable.jsx'
import { useDirection } from '../../hooks/useDirection.js'
import { count, fileSize } from '../../utils/format.js'

// Before copying: the size, where samples come from, and anything to know.
function LoadCheck({ check }) {
  const { id, verb, to, here } = useDirection()
  const sending = id === 'send'
  // The drive still has what a load leaves out. What a send leaves out may be
  // nowhere else, so that gets a warning.
  const onlyHere = [
    check.takesLeftOut > 0 && count(check.takesLeftOut, 'old take'),
    check.leftOut.files > 0 && `${count(check.leftOut.files, 'unused audio file')} (${fileSize(check.leftOut.size)})`,
  ].filter(Boolean)

  return (
    <>
      <p className="load__size">
        <strong>{fileSize(check.size)}</strong> to copy. {to} has {fileSize(check.free)} free.
      </p>
      {!check.fits && (
        <Notice tone="warning" title="This won't fit">
          It would leave {sending ? 'the drive' : 'your Mac'} almost full. Free up some space, or {verb.toLowerCase()} one set instead of the whole project.
        </Notice>
      )}
      {check.fits && check.low && (
        <Notice tone="warning" title="Space is getting low">
          This leaves {fileSize(check.free - check.size)} free {sending ? 'on the drive' : 'on your Mac'}.
          {sending && ' Older versions are full copies, so clearing some out is the quickest way to get space back.'}
        </Notice>
      )}
      {sending && onlyHere.length > 0 && (
        <Notice tone="warning" title="Some audio stays only on your Mac">
          Clean copies leave out {onlyHere.join(' and ')}. Keep the project on your Mac if you still want them.
        </Notice>
      )}
      <ul className="load__points">
        <li>
          {count(check.samples, 'sample')}
          {check.added > 0 && `, including ${check.added} from outside the project`}
        </li>
        {!sending && check.takesLeftOut > 0 && <li>{count(check.takesLeftOut, 'old take')} cleared from the copy</li>}
        {!sending && check.leftOut.files > 0 && (
          <li>
            {count(check.leftOut.files, 'unused file')} left {here} ({fileSize(check.leftOut.size)})
          </li>
        )}
        {check.review.length > 0 && <li>{count(check.review.length, 'sample')} to review afterwards</li>}
      </ul>
      <MissingSamples samples={check.missing} />
      {check.plugins.length > 0 && (
        <details className="load__details">
          <summary>{count(check.plugins.length, 'plugin')}</summary>
          <PluginTable plugins={check.plugins} />
        </details>
      )}
    </>
  )
}

export default LoadCheck

import MissingSamples from './MissingSamples.jsx'
import Notice from '../layout/Notice.jsx'
import PluginTable from '../projects/PluginTable.jsx'
import { count, fileSize } from '../../utils/format.js'

// Before copying: the size, where samples come from, and anything to know.
function LoadCheck({ check }) {
  return (
    <>
      <p className="load__size">
        <strong>{fileSize(check.size)}</strong> to copy. Your Mac has {fileSize(check.free)} free.
      </p>
      {!check.fits && (
        <Notice tone="warning" title="This won't fit">
          It would leave your Mac almost full. Free up some space, or load one set instead of the whole project.
        </Notice>
      )}
      <ul className="load__points">
        <li>
          {count(check.samples, 'sample')}
          {check.added > 0 && `, including ${check.added} from outside the project`}
        </li>
        {check.takesLeftOut > 0 && <li>{count(check.takesLeftOut, 'old take')} cleared from the copy</li>}
        {check.leftOut.files > 0 && (
          <li>
            {count(check.leftOut.files, 'unused file')} left on the drive ({fileSize(check.leftOut.size)})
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

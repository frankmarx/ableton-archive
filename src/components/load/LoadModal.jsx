import { useState } from 'react'
import EditableName from './EditableName.jsx'
import LoadCheck from './LoadCheck.jsx'
import LoadReport from './LoadReport.jsx'
import SaveIn from './SaveIn.jsx'
import SegmentedControl from '../forms/SegmentedControl.jsx'
import Loading from '../layout/Loading.jsx'
import Modal from '../modals/Modal.jsx'
import ProgressBar from '../layout/ProgressBar.jsx'
import { useFolders } from '../../hooks/useFolders.js'
import { useLoad } from '../../hooks/useLoad.js'
import { addressProblem, nameProblem } from '../../utils/saveAddress.js'
import './load.css'

// Load to MacBook, start to finish: pick a folder and a name, see what it
// needs, copy it, then read the report. `set` is the set you picked, which
// can still be switched to the whole project; without one, it's the whole
// project.
function LoadModal({ project, set, onClose, onLoaded, onArchive }) {
  const [setId, setSetId] = useState(set?.id ?? '')
  const [into, setInto] = useState('')
  const { root, folders } = useFolders()
  // Empty until it's changed, so a load keeps its own name.
  const [rename, setRename] = useState('')
  const problem = addressProblem(folders, into)
  const badName = nameProblem(folders, into, rename)
  const { check, error, job, running, result, load } = useLoad(project.id, setId, onLoaded)

  const original = setId ? set.name : project.name
  const name = rename || original
  const whole = setId ? '' : ', whole project'

  if (result) {
    return (
      <Modal key="report" title={`${result.name.replace(/ Project$/, '')} is on your MacBook`} wide onClose={onClose}>
        <LoadReport project={project} result={result} onArchive={onArchive} onClose={onClose} />
      </Modal>
    )
  }

  // Copying can't be stopped halfway, so the modal stays until it's done.
  if (running) {
    return (
      <Modal key="copy" title={`Loading ${name}${whole}`} onClose={() => {}}>
        <ProgressBar {...job} />
        <p className="modal-panel__text">Keep the drive plugged in.</p>
      </Modal>
    )
  }

  return (
    <Modal
      key="check"
      title={
        <>
          Load <EditableName name={name} original={original} onChange={setRename} />
          {whole}
        </>
      }
      wide
      onClose={onClose}
    >
      {badName && (
        <p className="load__error" role="alert">
          {badName}
        </p>
      )}
      {rename && !setId && !badName && <p className="modal-panel__text">Names the project folder. The sets inside keep their own names.</p>}
      {set && project.sets.length > 1 && (
        <SegmentedControl
          label="What to load"
          options={[
            { value: set.id, label: 'Just this set' },
            { value: '', label: `Whole project, ${project.sets.length} sets` },
          ]}
          value={setId}
          onChange={setSetId}
        />
      )}
      <SaveIn root={root} folders={folders} address={into} problem={problem} onAddress={setInto} />
      {!check && !error && <Loading label="Checking every sample" />}
      {error && (
        <p className="load__error" role="alert">
          {error}
        </p>
      )}
      {check && <LoadCheck check={check} />}
      <div className="modal-panel__actions">
        <button type="button" className="btn btn-primary" disabled={!check?.fits || Boolean(problem || badName)} onClick={() => load(into, rename)}>
          Load to MacBook
        </button>
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Cancel
        </button>
      </div>
    </Modal>
  )
}

export default LoadModal

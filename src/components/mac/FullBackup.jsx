import { useState } from 'react'
import BackupCheck from './BackupCheck.jsx'
import BackupReport from './BackupReport.jsx'
import Loading from '../layout/Loading.jsx'
import Modal from '../modals/Modal.jsx'
import ProgressBar from '../layout/ProgressBar.jsx'
import SaveIn from '../load/SaveIn.jsx'
import { useDirection } from '../../hooks/useDirection.js'
import { useFolders } from '../../hooks/useFolders.js'
import { useFullBackup } from '../../hooks/useFullBackup.js'
import { count } from '../../utils/format.js'
import { addressProblem } from '../../utils/saveAddress.js'
import '../load/load.css'

// Run full backup: what needs sending and how much room it takes, one folder
// for all the new copies, then the copying and a report.
//   started  a backup that was already running when the page opened
function FullBackup({ started, onClose, onDone }) {
  const { folders: getFolders } = useDirection()
  const { root, folders } = useFolders(getFolders)
  const [into, setInto] = useState('')
  const problem = addressProblem(folders, into)
  const { check, error, job, running, result, start, stop } = useFullBackup(started, onDone)

  if (result) {
    return (
      <Modal key="report" title={result.failed.length || result.left ? 'Backup finished, with some left out' : 'Backup finished'} wide onClose={onClose}>
        <BackupReport result={result} />
        <div className="modal-panel__actions">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Done
          </button>
        </div>
      </Modal>
    )
  }

  // The window stays until it's done. A project is never left half copied, so
  // stopping waits for the one it's on.
  if (running) {
    return (
      <Modal key="copy" title="Backing up your Mac's projects" onClose={() => {}}>
        <ProgressBar {...job} />
        <p className="modal-panel__text">Keep the drive plugged in and your Mac awake.</p>
        {error && (
          <p className="load__error" role="alert">
            {error}
          </p>
        )}
        <div className="modal-panel__actions">
          <button type="button" className="btn btn-secondary" disabled={job.stopping} onClick={stop}>
            {job.stopping ? 'Stopping after this project' : 'Stop after this project'}
          </button>
        </div>
      </Modal>
    )
  }

  const added = check?.projects.some((project) => !project.updates)
  const number = check?.projects.length ?? 0

  return (
    <Modal key="check" title="Run full backup" wide onClose={onClose}>
      {!check && !error && <Loading label="Checking every project" />}
      {error && (
        <p className="load__error" role="alert">
          {error}
        </p>
      )}
      {check && <BackupCheck check={check} />}
      {added && <SaveIn root={root} folders={folders} address={into} problem={problem} onAddress={setInto} />}
      <div className="modal-panel__actions">
        <button type="button" className="btn btn-primary" disabled={!number || !check.fits || Boolean(added && problem)} onClick={() => start(added ? into : '')}>
          {number ? `Back up ${count(number, 'project')}` : 'Back up'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Cancel
        </button>
      </div>
    </Modal>
  )
}

export default FullBackup

import './drive.css'

// Header: whether the drive is plugged in, and Sync drive.
function DriveStatus({ connected, syncing, onSync }) {
  return (
    <>
      <p className={connected ? 'drive-status drive-status--on' : 'drive-status'}>
        <span className="drive-status__dot" aria-hidden="true" />
        {connected ? 'Drive connected' : 'Drive not connected'}
      </p>
      <button type="button" className="btn btn-primary btn--small" disabled={syncing || !connected} onClick={onSync}>
        {syncing ? 'Syncing' : 'Sync drive'}
      </button>
    </>
  )
}

export default DriveStatus

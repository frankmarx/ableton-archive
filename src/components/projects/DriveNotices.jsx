import Notice from '../layout/Notice.jsx'
import { count } from '../../utils/format.js'

// Anything to know about the drive or the last sync.
function DriveNotices({ archive, syncError, error }) {
  return (
    <>
      {(syncError || error) && (
        <Notice tone="warning" title={syncError ? "The sync didn't finish" : "Can't reach the app"}>
          {syncError || error}
        </Notice>
      )}
      {!archive.connected && archive.syncedAt && (
        <Notice title="Drive not connected">You can still browse. Plug it in to load a project.</Notice>
      )}
      {archive.unreadable > 0 && (
        <Notice tone="warning" title="Some of the drive couldn't be read">
          {count(archive.unreadable, 'item')} skipped in the last sync.
        </Notice>
      )}
    </>
  )
}

export default DriveNotices

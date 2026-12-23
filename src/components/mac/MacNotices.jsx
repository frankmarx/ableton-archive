import Notice from '../layout/Notice.jsx'
import { count } from '../../utils/format.js'

// Anything to know about the Mac's folder or the clean one on the drive.
function MacNotices({ mac, error }) {
  return (
    <>
      {error && (
        <Notice tone="warning" title="Can't reach the app">
          {error}
        </Notice>
      )}
      {!mac.cleanFolder && (
        <Notice title="Pick a clean folder to back up to">
          Choose a new folder on your drive. Only projects sent from this app go in it, away from your old ones.
        </Notice>
      )}
      {mac.cleanFolder && !mac.connected && (
        <Notice title={mac.drivePluggedIn ? "Can't find the clean folder" : 'Drive not connected'}>
          {mac.drivePluggedIn
            ? `${mac.cleanFolder} isn't there. If it was moved or renamed, press Change and pick it again.`
            : "You can still browse. Plug it in to see what's backed up, and to send a project."}
        </Notice>
      )}
      {mac.unreadable > 0 && (
        <Notice tone="warning" title="Some of your projects folder couldn't be read">
          {count(mac.unreadable, 'item')} skipped.
        </Notice>
      )}
    </>
  )
}

export default MacNotices

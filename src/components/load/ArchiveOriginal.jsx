import { useState } from 'react'
import ArchiveButton from '../projects/ArchiveButton.jsx'
import { count } from '../../utils/format.js'

// At the end of a load: hide the original, now that there's a copy here.
// Loading one set of several leaves the others behind, so it says so.
function ArchiveOriginal({ project, loaded, onArchive }) {
  const [done, setDone] = useState(false)
  const others = project.sets.length - loaded

  async function archive(...choice) {
    await onArchive(...choice)
    setDone(true)
  }

  if (project.archived) return null
  if (done) return <p className="modal-panel__text">The original is archived. It's still on the drive, under Archived in this app.</p>

  return (
    <div className="load__archive">
      <p className="modal-panel__text">
        Sounds right? Archive the original to hide it from the list. It stays on the drive.
        {others > 0 && ` That also hides ${count(others, 'other set')} you didn't load.`}
      </p>
      <ArchiveButton project={project} label="Archive the original" onArchive={archive} />
    </div>
  )
}

export default ArchiveOriginal

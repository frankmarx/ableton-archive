import BackupProblems from './BackupProblems.jsx'
import { count, fileSize } from '../../utils/format.js'

// After a full backup: what went over, and anything that didn't.
function BackupReport({ result }) {
  const { sent, failed, newer, left } = result
  const size = sent.reduce((sum, project) => sum + project.size, 0)
  const older = sent.filter((project) => project.older).length
  const deleted = sent.reduce((sum, project) => sum + (project.olderRemoved ?? 0), 0)

  return (
    <>
      <p className="modal-panel__text">
        {sent.length > 0 ? `${count(sent.length, 'project')} backed up, ${fileSize(size)} in all.` : 'Nothing was backed up.'}
        {left > 0 && ` It stopped with ${count(left, 'project')} still to go. Run it again to carry on from there.`}
      </p>
      {older > 0 && (
        <p className="modal-panel__text">
          {count(older, 'older version')} kept from what was replaced.
          {deleted > 0 && ` ${count(deleted, 'older version')} deleted, as set in settings.json.`}
        </p>
      )}
      <BackupProblems projects={sent} failed={failed} newer={newer} />
      {sent.length > 0 && (
        <details className="load__details">
          <summary>What was backed up</summary>
          <ul className="sample-list">
            {sent.map((project) => (
              <li key={project.folder}>
                <p className="sample-list__name">{project.name}</p>
                <p className="sample-list__path">{project.folder}</p>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  )
}

export default BackupReport

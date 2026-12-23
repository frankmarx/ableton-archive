import BackupProblems from './BackupProblems.jsx'
import Notice from '../layout/Notice.jsx'
import { count, fileSize } from '../../utils/format.js'

const total = (projects, of) => projects.reduce((sum, project) => sum + of(project), 0)

// Before a full backup: how much there is, whether it fits, and anything that
// won't make it onto the drive.
function BackupCheck({ check }) {
  const { projects, newer, failed, size, free, fits, low, keepOlder } = check
  const added = projects.filter((project) => !project.updates)
  const updated = projects.filter((project) => project.updates)
  const takes = total(projects, (project) => project.takesLeftOut)
  const unused = total(projects, (project) => project.leftOut.files)
  const onlyHere = [
    takes > 0 && count(takes, 'old take'),
    unused > 0 && `${count(unused, 'unused audio file')} (${fileSize(total(projects, (project) => project.leftOut.size))})`,
  ].filter(Boolean)

  const list = (label, group) =>
    group.length > 0 && (
      <details className="load__details">
        <summary>
          {count(group.length, 'project')} {label}, {fileSize(total(group, (project) => project.size))}
        </summary>
        <ul className="sample-list">
          {group.map((project) => (
            <li key={`${project.name}/${project.updates}`}>
              <p className="sample-list__name">{project.name}</p>
              <p className="sample-list__path">
                {fileSize(project.size)}
                {project.updates && `, updates ${project.updates}`}
              </p>
            </li>
          ))}
        </ul>
      </details>
    )

  return (
    <>
      {projects.length > 0 ? (
        <p className="load__size">
          <strong>{fileSize(size)}</strong> to copy. The drive has {fileSize(free)} free.
        </p>
      ) : (
        <p className="modal-panel__text">There's nothing a full backup can send right now.</p>
      )}
      {!fits && projects.length > 0 && (
        <Notice tone="warning" title="This won't fit">
          It would leave the drive almost full. Free up some space, or send the projects that matter most one at a time.
        </Notice>
      )}
      {fits && low && projects.length > 0 && (
        <Notice tone="warning" title="Space is getting low">
          This leaves {fileSize(free - size)} free on the drive. Older versions are full copies, so clearing some out is the quickest way to get
          space back.
        </Notice>
      )}
      {onlyHere.length > 0 && (
        <Notice tone="warning" title="Some audio stays only on your Mac">
          Clean copies leave out {onlyHere.join(' and ')}. Keep those projects on your Mac if you still want them.
        </Notice>
      )}
      {list('not backed up', added)}
      {list('out of date', updated)}
      <BackupProblems projects={projects} failed={failed} newer={newer} />
      {updated.length > 0 && (
        <p className="modal-panel__text">
          Out of date copies are updated where they are now. What they replace is kept as an older version.
          {keepOlder && ` Only the newest ${keepOlder} of each project are kept, so older ones may be deleted.`}
        </p>
      )}
      {projects.length > 0 && <p className="modal-panel__text">Sends what you last saved in Live, so save first if it's open.</p>}
    </>
  )
}

export default BackupCheck

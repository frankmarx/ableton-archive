import { count } from '../../utils/format.js'

// What a full backup leaves out or can't be sure of, before it runs and after.
//   projects  [{ name, missing, review }]
//   failed    [{ name, reason }]
//   newer     names of copies with a later save than the Mac's
function BackupProblems({ projects, failed, newer }) {
  const missing = projects.filter((project) => project.missing.length > 0)
  const review = projects.filter((project) => project.review > 0)
  const groups = [
    {
      title: `${count(failed.length, 'project')} couldn't be backed up`,
      entries: failed.map(({ name, reason }) => ({ name, text: reason })),
    },
    {
      title: `${count(newer.length, 'project')} skipped, with a newer save on the drive`,
      entries: newer.map((name) => ({ name, text: "Open its page to compare the two. You can still update the drive's version from there." })),
    },
    {
      title: `${count(missing.length, 'project')} with missing samples`,
      entries: missing.map((project) => ({ name: project.name, text: project.missing.join(', ') })),
    },
    {
      title: `${count(review.length, 'project')} with samples to review`,
      entries: review.map((project) => ({ name: project.name, text: `${count(project.review, 'sample')}, listed in the copy's Sent to drive.txt` })),
    },
  ]

  return groups
    .filter((group) => group.entries.length > 0)
    .map((group) => (
      <details key={group.title} className="load__details load__details--missing">
        <summary>{group.title}</summary>
        <ul className="sample-list">
          {group.entries.map(({ name, text }, i) => (
            <li key={`${name}/${i}`}>
              <p className="sample-list__name">{name}</p>
              <p className="sample-list__path">{text}</p>
            </li>
          ))}
        </ul>
      </details>
    ))
}

export default BackupProblems

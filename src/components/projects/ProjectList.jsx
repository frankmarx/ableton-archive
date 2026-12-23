import { useState } from 'react'
import ProjectRow from './ProjectRow.jsx'
import './projects.css'

// Every project on the drive, one row each. A row opens to show the sets
// inside; a search that matched a set opens its project by itself.
//   found  searchProjects() results: [{ project, hits }]
function ProjectList({ found, onLoad }) {
  const [toggled, setToggled] = useState(() => new Map())

  return (
    <ul className="project-list">
      {found.map(({ project, hits }) => {
        const open = toggled.get(project.id) ?? Boolean(hits)
        return (
          <ProjectRow
            key={project.id}
            project={project}
            hits={hits}
            open={open}
            onToggle={() => setToggled((current) => new Map(current).set(project.id, !open))}
            onLoad={onLoad}
          />
        )
      })}
    </ul>
  )
}

export default ProjectList

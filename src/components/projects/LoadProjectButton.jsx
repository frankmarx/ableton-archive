import { useDirection } from '../../hooks/useDirection.js'

// Loads or sends every set in a project together. Only shown when there's more than
// one: with a single set, loading that set is loading the project.
function LoadProjectButton({ project, onLoad }) {
  const { verb } = useDirection()
  if (project.sets.length < 2) return null

  return (
    <button type="button" className="btn btn-primary btn--small" onClick={() => onLoad(project)}>
      {verb} whole project ({project.sets.length} sets)
    </button>
  )
}

export default LoadProjectButton

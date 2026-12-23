import { useState } from 'react'
import PluginList from './PluginList.jsx'
import SetFacts from './SetFacts.jsx'
import { useDirection } from '../../hooks/useDirection.js'
import { count } from '../../utils/format.js'

// One set inside a project: its facts, its plugins, and its load button.
function SetRow({ project, set, hit, onLoad }) {
  const [showPlugins, setShowPlugins] = useState(false)
  const { button, oneSet } = useDirection()

  return (
    <li className={hit ? 'set set--hit' : 'set'}>
      <div className="set__row">
        <div className="set__main">
          <p className="set__name">{set.name}</p>
          <SetFacts set={set} />
        </div>
        <div className="set__actions">
          {set.plugins.length > 0 && (
            <button type="button" className="btn-text" aria-expanded={showPlugins} onClick={() => setShowPlugins((show) => !show)}>
              {showPlugins ? 'Hide plugins' : count(set.plugins.length, 'plugin')}
            </button>
          )}
          <button type="button" className="btn btn-secondary btn--small" disabled={set.broken} onClick={() => onLoad(project, set)}>
            {set.broken ? "Can't be read" : project.sets.length === 1 ? button : oneSet}
          </button>
        </div>
      </div>
      {showPlugins && <PluginList projectId={project.id} setId={set.id} />}
    </li>
  )
}

export default SetRow

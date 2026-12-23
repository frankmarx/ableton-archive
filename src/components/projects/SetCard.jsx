import { useState } from 'react'
import PluginList from './PluginList.jsx'
import SetFacts from './SetFacts.jsx'
import Modal from '../modals/Modal.jsx'
import { useDirection } from '../../hooks/useDirection.js'
import { count } from '../../utils/format.js'

// One set on a project's page. Its plugins open in a modal, since the list
// is wider than a card.
function SetCard({ project, set, onLoad }) {
  const [showPlugins, setShowPlugins] = useState(false)
  const { button, oneSet } = useDirection()
  // With several sets, the whole-project button is the main one.
  const only = project.sets.length === 1

  return (
    <article className="card card--set">
      <h2 className="card__name">{set.name}</h2>
      <SetFacts set={set} />
      <div className="card__actions">
        <button type="button" className={`btn ${only ? 'btn-primary' : 'btn-secondary'} btn--small`} disabled={set.broken} onClick={() => onLoad(project, set)}>
          {set.broken ? "Can't be read" : only ? button : oneSet}
        </button>
        {set.plugins.length > 0 && (
          <button type="button" className="btn-text" onClick={() => setShowPlugins(true)}>
            {count(set.plugins.length, 'plugin')}
          </button>
        )}
      </div>
      {showPlugins && (
        <Modal title={`Plugins in ${set.name}`} wide onClose={() => setShowPlugins(false)}>
          <PluginList projectId={project.id} setId={set.id} />
          <div className="modal-panel__actions">
            <button type="button" className="btn btn-secondary btn--small" onClick={() => setShowPlugins(false)}>
              Close
            </button>
          </div>
        </Modal>
      )}
    </article>
  )
}

export default SetCard

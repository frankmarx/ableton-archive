import { useEffect, useState } from 'react'
import PluginTable from './PluginTable.jsx'
import { getPlugins } from '../../services/archive.js'

// A set's plugins, fetched when the list is opened.
function PluginList({ projectId, setId }) {
  const [plugins, setPlugins] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    getPlugins(projectId, setId, { signal: controller.signal })
      .then(setPlugins)
      .catch((err) => err.name !== 'AbortError' && setError(err.message))
    return () => controller.abort()
  }, [projectId, setId])

  if (error) return <p className="plugins__note">{error}</p>
  if (!plugins) return <p className="plugins__note">Looking for these on your Mac</p>
  return <PluginTable plugins={plugins} />
}

export default PluginList

import './plugins.css'

// Plugins with the tracks they're on. "Installed" means one with that name
// is in the Mac's plugin folders; no match isn't proof it's gone.
function PluginTable({ plugins }) {
  const unmatched = plugins.filter((plugin) => !plugin.installed).length

  return (
    <div className="plugins">
      <table className="plugins__table">
        <thead>
          <tr>
            <th>Plugin</th>
            <th>Type</th>
            <th>Tracks</th>
            <th>On this Mac</th>
          </tr>
        </thead>
        <tbody>
          {plugins.map((plugin) => (
            <tr key={`${plugin.name} ${plugin.format}`}>
              <td>{plugin.name}</td>
              <td>{plugin.format}</td>
              <td>{plugin.tracks.join(', ')}</td>
              <td className={plugin.installed ? 'plugins__installed' : ''}>{plugin.installed ? 'Installed' : 'Not found by name'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {unmatched > 0 && (
        <p className="plugins__note">
          Some plugins, like Waves, install under a different name, so "Not found by name" doesn't always mean it's missing.
        </p>
      )}
    </div>
  )
}

export default PluginTable

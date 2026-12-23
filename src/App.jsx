import MacPage from './pages/MacPage.jsx'
import ProjectsPage from './pages/ProjectsPage.jsx'
import { DirectionContext } from './hooks/useDirection.js'
import { usePlace } from './hooks/usePlace.js'
import { LOAD, SEND } from './utils/directions.js'

// The two views: the drive, whose projects load onto the Mac, and the Mac,
// whose projects go to the drive.
function App() {
  const place = usePlace()

  return (
    <DirectionContext value={place.where === 'mac' ? SEND : LOAD}>
      {place.where === 'mac' ? <MacPage place={place} /> : <ProjectsPage place={place} />}
    </DirectionContext>
  )
}

export default App

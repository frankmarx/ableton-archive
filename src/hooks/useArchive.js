import { useCallback, useEffect, useState } from 'react'
import { getArchive } from '../services/archive.js'

// The project list and the drive's state. archive null = loading. Checks
// again when you come back to the tab, so plugging in the drive shows up.
export function useArchive() {
  const [archive, setArchive] = useState(null)
  const [error, setError] = useState('')

  const refresh = useCallback(
    () =>
      getArchive()
        .then((next) => {
          setArchive(next)
          setError('')
        })
        .catch((err) => setError(err.message)),
    [],
  )

  useEffect(() => {
    refresh()
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [refresh])

  return { archive, error, refresh }
}

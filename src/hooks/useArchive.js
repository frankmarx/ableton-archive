import { useCallback, useEffect, useState } from 'react'
// A project list and the drive's state. archive null = loading. Checks again
// when you come back to the tab, so plugging in the drive or saving in Live
// shows up.
//   getList  getArchive for the drive, getMac for the Mac
export function useArchive(getList) {
  const [archive, setArchive] = useState(null)
  const [error, setError] = useState('')

  const refresh = useCallback(
    () =>
      getList()
        .then((next) => {
          setArchive(next)
          setError('')
        })
        .catch((err) => setError(err.message)),
    [getList],
  )

  useEffect(() => {
    refresh()
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [refresh])

  return { archive, error, refresh }
}

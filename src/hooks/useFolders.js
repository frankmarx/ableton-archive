import { useEffect, useState } from 'react'

// The main folder copies go in, and what's inside it. If they
// can't be listed, typing one still works.
export function useFolders(getFolders) {
  const [found, setFound] = useState({ root: '', folders: [] })

  useEffect(() => {
    const controller = new AbortController()
    getFolders({ signal: controller.signal }).then(setFound, () => {})
    return () => controller.abort()
  }, [getFolders])

  return found
}

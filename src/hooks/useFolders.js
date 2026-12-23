import { useEffect, useState } from 'react'
import { getFolders } from '../services/archive.js'

// The main projects folder on the Mac and what's inside it. If they
// can't be listed, typing one still works.
export function useFolders() {
  const [found, setFound] = useState({ root: '', folders: [] })

  useEffect(() => {
    const controller = new AbortController()
    getFolders({ signal: controller.signal }).then(setFound, () => {})
    return () => controller.abort()
  }, [])

  return found
}

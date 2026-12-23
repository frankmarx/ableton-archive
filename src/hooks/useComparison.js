import { useEffect, useState } from 'react'
import { compareCopy } from '../services/archive.js'

// What's different between a project on the Mac and one copy on the drive.
// Checks again whenever the list does (`list`), keeping the last answer up.
export function useComparison(projectId, folder, list) {
  const [found, setFound] = useState({ comparison: null, error: '' })

  useEffect(() => {
    const controller = new AbortController()
    compareCopy(projectId, folder, { signal: controller.signal })
      .then((comparison) => setFound({ comparison, error: '' }))
      .catch((err) => err.name !== 'AbortError' && setFound({ comparison: null, error: err.message }))
    return () => controller.abort()
  }, [projectId, folder, list])

  return found
}

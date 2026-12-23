import { useEffect, useState } from 'react'
import { startSync } from '../services/archive.js'
import { useJob } from './useJob.js'

// "Sync drive": starts it, follows it, and refreshes the list at the end.
// `current` is the job already running when the page opened, if any.
export function useSync(current, refresh) {
  const [error, setError] = useState('')
  const { job, running, watch } = useJob((finished) => {
    if (finished.status === 'failed') setError(finished.error)
    refresh()
  })

  // Pick a running sync back up after a page reload.
  const resumeId = current?.type === 'sync' && current.status === 'running' ? current.id : null
  useEffect(() => {
    if (resumeId) watch({ id: resumeId, status: 'running', message: 'Syncing', done: 0, total: 0 })
  }, [resumeId, watch])

  async function sync() {
    setError('')
    try {
      watch(await startSync())
    } catch (err) {
      setError(err.message)
    }
  }

  return { job, running, error, sync }
}

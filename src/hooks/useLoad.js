import { useEffect, useState } from 'react'
import { checkLoad, startLoad } from '../services/archive.js'
import { useJob } from './useJob.js'

// One trip through the load modal: check what's needed, copy, report.
//   setId  the set to load, or '' for the whole project
export function useLoad(projectId, setId, onLoaded) {
  const [checked, setChecked] = useState({ for: null, check: null, error: '' })
  const [startError, setStartError] = useState('')
  const { job, running, watch } = useJob((finished) => finished.status === 'done' && onLoaded())

  const key = `${projectId}/${setId}`
  useEffect(() => {
    const controller = new AbortController()
    checkLoad(projectId, setId, { signal: controller.signal })
      .then((check) => setChecked({ for: key, check, error: '' }))
      .catch((err) => err.name !== 'AbortError' && setChecked({ for: key, check: null, error: err.message }))
    return () => controller.abort()
  }, [key, projectId, setId])

  async function load(into, name) {
    setStartError('')
    try {
      watch(await startLoad(projectId, setId, into, name))
    } catch (err) {
      setStartError(err.message)
    }
  }

  // The last check is for the other choice until the new one arrives.
  const current = checked.for === key ? checked : { check: null, error: '' }
  return {
    check: current.check,
    error: startError || current.error || (job?.status === 'failed' ? job.error : ''),
    job,
    running,
    result: job?.status === 'done' ? job.result : null,
    load,
  }
}

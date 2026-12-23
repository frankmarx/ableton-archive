import { useEffect, useState } from 'react'
import { useDirection } from './useDirection.js'
import { useJob } from './useJob.js'

// One trip through the load modal: check what's needed, copy, report.
//   setId  the set to copy, or '' for the whole project
//   copy   the folder of the drive's copy to update, or undefined
export function useLoad(projectId, setId, copy, onLoaded) {
  const { check: checkCopy, start } = useDirection()
  const [checked, setChecked] = useState({ for: null, check: null, error: '' })
  const [startError, setStartError] = useState('')
  const { job, running, watch } = useJob((finished) => finished.status === 'done' && onLoaded())

  const key = `${projectId}/${setId}`
  useEffect(() => {
    const controller = new AbortController()
    checkCopy(projectId, setId, { copy, signal: controller.signal })
      .then((check) => setChecked({ for: key, check, error: '' }))
      .catch((err) => err.name !== 'AbortError' && setChecked({ for: key, check: null, error: err.message }))
    return () => controller.abort()
  }, [checkCopy, key, projectId, setId, copy])

  async function load(into, name) {
    setStartError('')
    try {
      watch(await start(projectId, setId, into, name, copy))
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

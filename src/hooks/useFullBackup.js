import { useEffect, useState } from 'react'
import { useJob } from './useJob.js'
import { checkBackup, startBackup, stopJob } from '../services/archive.js'

// A full backup, start to finish: check what needs it, send it all, report.
//   started  one that's already running, or null
//   onDone   the drive changed, so the list should be read again
export function useFullBackup(started, onDone) {
  const [checked, setChecked] = useState({ check: null, error: '' })
  const [startError, setStartError] = useState('')
  const { job, running, watch } = useJob(onDone, started)
  const checking = !job

  useEffect(() => {
    if (!checking) return undefined
    const controller = new AbortController()
    checkBackup({ signal: controller.signal })
      .then((check) => setChecked({ check, error: '' }))
      .catch((err) => err.name !== 'AbortError' && setChecked({ check: null, error: err.message }))
    return () => controller.abort()
  }, [checking])

  const attempt = async (task) => {
    setStartError('')
    try {
      await task()
    } catch (err) {
      setStartError(err.message)
    }
  }

  return {
    check: checked.check,
    error: startError || checked.error || (job?.status === 'failed' ? job.error : ''),
    job,
    running,
    result: job?.status === 'done' ? job.result : null,
    start: (into) => attempt(async () => watch(await startBackup(into))),
    // The job says it's stopping the next time it's polled.
    stop: () => attempt(stopJob),
  }
}

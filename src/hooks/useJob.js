import { useEffect, useRef, useState } from 'react'
import { getJob } from '../services/archive.js'

const POLL_MS = 400

// Follows a long task (a sync or a load) until it finishes. watch(job)
// starts following; onFinish gets the finished job. `started` is one that was
// already running.
export function useJob(onFinish, started = null) {
  const [job, setJob] = useState(started)
  const onFinishRef = useRef(onFinish)
  useEffect(() => {
    onFinishRef.current = onFinish
  })

  const running = job?.status === 'running'
  const id = job?.id

  useEffect(() => {
    if (!running) return undefined
    let timer
    let stopped = false
    const poll = async () => {
      const next = await getJob().catch(() => null)
      if (stopped) return
      if (next?.id === id) {
        setJob(next)
        if (next.status !== 'running') {
          onFinishRef.current?.(next)
          return
        }
      } else if (next) {
        setJob(null)
        return
      }
      timer = setTimeout(poll, POLL_MS)
    }
    timer = setTimeout(poll, POLL_MS)
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [running, id])

  return { job, running, watch: setJob }
}

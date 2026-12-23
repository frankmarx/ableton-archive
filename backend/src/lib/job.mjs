// One long task at a time (a sync, a load, a send or a full backup), which the app polls.

import { httpError } from './httpError.mjs'

let job = null

export const currentJob = () => job

// task(progress, stopping) gets a function to report { message, done, total },
// and one that says if the user asked it to stop. Only a full backup looks.
export function startJob(type, task) {
  if (job?.status === 'running') {
    throw httpError(409, job.type === 'sync' ? 'A drive sync is still running.' : 'Another project is still copying.')
  }
  const started = { id: Date.now().toString(36), type, status: 'running', message: '', done: 0, total: 0, stopping: false }
  job = started
  task((progress) => Object.assign(started, progress), () => started.stopping)
    .then((result) => Object.assign(started, { status: 'done', result }))
    .catch((error) => {
      if (!error.status) console.error(error)
      Object.assign(started, { status: 'failed', error: error.message })
    })
  return started
}

export function stopJob() {
  if (job?.status === 'running') job.stopping = true
  return job
}

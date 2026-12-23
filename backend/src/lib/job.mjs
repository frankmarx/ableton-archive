// One long task at a time (a sync, a load or a send), which the app polls.

import { httpError } from './httpError.mjs'

let job = null

export const currentJob = () => job

// task(progress) gets a function to report { message, done, total }.
export function startJob(type, task) {
  if (job?.status === 'running') {
    throw httpError(409, job.type === 'sync' ? 'A drive sync is still running.' : 'Another project is still copying.')
  }
  const started = { id: Date.now().toString(36), type, status: 'running', message: '', done: 0, total: 0 }
  job = started
  task((progress) => Object.assign(started, progress))
    .then((result) => Object.assign(started, { status: 'done', result }))
    .catch((error) => {
      if (!error.status) console.error(error)
      Object.assign(started, { status: 'failed', error: error.message })
    })
  return started
}

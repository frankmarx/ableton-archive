// The two ways a project can go, and everything that differs between them:
// loading from the drive to the Mac, and sending from the Mac to the drive.

import { checkLoad, checkSend, getFolders, getPlugins, startLoad, startSend } from '../services/archive.js'

export const LOAD = {
  id: 'load',
  verb: 'Load',
  doing: 'Loading',
  button: 'Load to MacBook',
  oneSet: 'Load this set',
  what: 'What to load',
  here: 'on the drive',
  to: 'Your Mac',
  done: 'is on your MacBook',
  check: checkLoad,
  start: startLoad,
  folders: getFolders,
  plugins: getPlugins,
}

export const SEND = {
  id: 'send',
  verb: 'Send',
  doing: 'Sending',
  button: 'Send to Harddrive',
  oneSet: 'Send this set',
  what: 'What to send',
  here: 'on your Mac',
  to: 'The drive',
  done: 'is on your harddrive',
  check: checkSend,
  start: startSend,
  folders: (options) => getFolders({ ...options, sending: true }),
  plugins: (projectId, setId, options) => getPlugins(projectId, setId, { ...options, onMac: true }),
}

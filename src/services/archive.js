import { callBackend } from './backendApi.js'

// Calls behind the project list and loading (backend/src/routes/).

export const getArchive = (options) => callBackend('/archive', options)

// The projects on the Mac, and their copies in the clean folder.
export const getMac = (options) => callBackend('/mac', options)

export const getJob = async () => (await callBackend('/job')).job

export const startSync = async () => (await callBackend('/sync', { method: 'POST' })).job

export const setArchived = (projectId, archived) => callBackend('/archived', { method: 'POST', body: { projectId, archived } })

export const saveDriveFolder = (driveFolder) => callBackend('/settings', { method: 'PUT', body: { driveFolder } })

export const saveMacFolder = (macFolder) => callBackend('/settings', { method: 'PUT', body: { macFolder } })

export const saveCleanFolder = (cleanFolder) => callBackend('/settings', { method: 'PUT', body: { cleanFolder } })

export const getPlugins = async (projectId, setId, { onMac = false, ...options } = {}) =>
  (await callBackend(`/plugins?${new URLSearchParams({ project: projectId, set: setId, on: onMac ? 'mac' : 'drive' })}`, options)).plugins

// setId '' = the whole project.
export const checkLoad = (projectId, setId, { signal } = {}) =>
  callBackend('/check', { signal, method: 'POST', body: { projectId, setId } })

export const getFolders = ({ sending = false, ...options } = {}) => callBackend(sending ? '/folders?for=send' : '/folders', options)

// into: a folder inside the main projects folder. '' = the main one, 'Beats/'
// = Beats, 'Beats/New' = a new folder in Beats.
// name: a new name for the copy, or '' to keep its own.
export const startLoad = async (projectId, setId, into, name) =>
  (await callBackend('/load', { method: 'POST', body: { projectId, setId, into, name } })).job

// The same two for sending to the drive. With `copy`, the folder of a copy
// that's already there, they update it, and the rest is left to the backend.
export const checkSend = (projectId, setId, { copy, ...options } = {}) =>
  callBackend('/send/check', { ...options, method: 'POST', body: { projectId, setId, copy } })

export const startSend = async (projectId, setId, into, name, copy) =>
  (await callBackend('/send', { method: 'POST', body: { projectId, setId, into, name, copy } })).job

export const compareCopy = (projectId, copy, options) => callBackend('/compare', { ...options, method: 'POST', body: { projectId, copy } })

// Sends every project that needs it. New copies all go in `into`.
export const checkBackup = (options) => callBackend('/backup/check', { ...options, method: 'POST', body: {} })

export const startBackup = async (into) => (await callBackend('/backup', { method: 'POST', body: { into } })).job

export const stopJob = async () => (await callBackend('/job/stop', { method: 'POST', body: {} })).job

export const openInAbleton = (file) => callBackend('/open', { method: 'POST', body: { file } })
export const showInFinder = (file) => callBackend('/open', { method: 'POST', body: { file, reveal: true } })

export const audioUrl = (file) => `/api/audio?${new URLSearchParams({ file })}`

import { callBackend } from './backendApi.js'

// Calls behind the project list and loading (backend/src/routes/).

export const getArchive = (options) => callBackend('/archive', options)

export const getJob = async () => (await callBackend('/job')).job

export const startSync = async () => (await callBackend('/sync', { method: 'POST' })).job

export const setArchived = (projectId, archived) => callBackend('/archived', { method: 'POST', body: { projectId, archived } })

export const saveDriveFolder = (driveFolder) => callBackend('/settings', { method: 'PUT', body: { driveFolder } })

export const getPlugins = async (projectId, setId, options) =>
  (await callBackend(`/plugins?${new URLSearchParams({ project: projectId, set: setId })}`, options)).plugins

// setId '' = the whole project.
export const checkLoad = (projectId, setId, options) =>
  callBackend('/check', { ...options, method: 'POST', body: { projectId, setId } })

export const getFolders = (options) => callBackend('/folders', options)

// into: a folder inside the main projects folder. '' = the main one, 'Beats/'
// = Beats, 'Beats/New' = a new folder in Beats.
// name: a new name for the copy, or '' to keep its own.
export const startLoad = async (projectId, setId, into, name) =>
  (await callBackend('/load', { method: 'POST', body: { projectId, setId, into, name } })).job

export const openInAbleton = (file) => callBackend('/open', { method: 'POST', body: { file } })
export const showInFinder = (file) => callBackend('/open', { method: 'POST', body: { file, reveal: true } })

export const audioUrl = (file) => `/api/audio?${new URLSearchParams({ file })}`

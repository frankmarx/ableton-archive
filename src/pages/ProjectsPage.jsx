import { useState } from 'react'
import AppHeader from '../components/layout/AppHeader.jsx'
import BrowseView from '../components/projects/BrowseView.jsx'
import DriveNotices from '../components/projects/DriveNotices.jsx'
import DriveStatus from '../components/projects/DriveStatus.jsx'
import FolderSetting from '../components/projects/FolderSetting.jsx'
import Loading from '../components/layout/Loading.jsx'
import LoadModal from '../components/load/LoadModal.jsx'
import Notice from '../components/layout/Notice.jsx'
import PlaceTabs from '../components/layout/PlaceTabs.jsx'
import ProgressBar from '../components/layout/ProgressBar.jsx'
import ProjectView from '../components/projects/ProjectView.jsx'
import { useArchive } from '../hooks/useArchive.js'
import { useBrowseOptions } from '../hooks/useBrowseOptions.js'
import { useSync } from '../hooks/useSync.js'
import { getArchive, saveDriveFolder, setArchived } from '../services/archive.js'
import { landing, parentOf } from '../utils/directories.js'
import { count, formatDate } from '../utils/format.js'
import './ProjectsPage.css'

const NONE = []

// The drive: browsing it, one project's page, and the modal that loads a set
// or a whole project.
function ProjectsPage({ place }) {
  const { archive, error, refresh } = useArchive(getArchive)
  const { job, running, error: syncError, sync } = useSync(archive?.job, refresh)
  const { where, folder, projectId, openFolder, openProject, openPlace } = place
  const options = useBrowseOptions()
  const [choice, setChoice] = useState(null)
  const [wantArchived, setWantArchived] = useState(false)

  if (!archive) {
    return error ? (
      <main className="container projects-page">
        <Notice tone="warning" title="Can't reach the app">
          {error}
        </Notice>
      </main>
    ) : (
      <Loading label="Loading projects" fill />
    )
  }

  const everything = archive.projects ?? NONE
  const archivedCount = everything.filter((entry) => entry.archived).length
  const project = everything.find((entry) => entry.id === projectId)
  // Archived projects have a list of their own; the two are never mixed.
  const showArchived = project ? project.archived : wantArchived && archivedCount > 0
  const projects = everything.filter((entry) => entry.archived === showArchived)
  const sets = projects.reduce((sum, entry) => sum + entry.sets.length, 0)
  // No set = the whole project.
  const load = (from, set) => setChoice({ project: from, set })

  // A folder link always means the directory view, starting fresh.
  function goToFolder(path) {
    options.onView('directories')
    options.onSearch('')
    openFolder(path)
  }

  function switchList() {
    setWantArchived(!showArchived)
    options.onSearch('')
    openFolder('')
  }

  async function changeDriveFolder(path) {
    await saveDriveFolder(path)
    await refresh()
  }

  // The project's directory, unless it's the top one or you came from All.
  const home = project && options.view === 'directories' ? parentOf(project.folder) : ''
  const isTop = home === landing(projects, '')
  const goBack = () => {
    setWantArchived(showArchived)
    openFolder(isTop ? '' : home)
  }

  // Its id changes with its folder's name, so its page is left behind.
  async function archiveProject(entry, archived) {
    await setArchived(entry.id, archived)
    if (project) goBack()
    await refresh()
  }

  return (
    <>
      <AppHeader>
        <PlaceTabs where={where} onOpen={openPlace} />
        <DriveStatus connected={archive.connected} syncing={running} onSync={sync} />
      </AppHeader>
      <main className="container projects-page">
        {!project && (
          <div className="projects-page__head">
            <h1 className="projects-page__title">{showArchived ? 'Archived projects' : 'Projects on your drive'}</h1>
            {archive.syncedAt && (
              <p className="projects-page__count">
                {count(projects.length, 'project')} with {count(sets, 'set')}. Last synced {formatDate(archive.syncedAt)}.{' '}
                {archivedCount > 0 && (
                  <button type="button" className="btn-text" onClick={switchList}>
                    {showArchived ? 'Back to your projects' : `Show ${archivedCount} archived`}
                  </button>
                )}
              </p>
            )}
            <FolderSetting label="Drive folder" folder={archive.driveFolder} onSave={changeDriveFolder} />
          </div>
        )}
        {running && <ProgressBar {...job} />}
        <DriveNotices archive={archive} syncError={syncError} error={error} />

        {project && (
          <ProjectView
            key={project.id}
            project={project}
            projects={projects}
            root={archive.driveFolder}
            back={home && !isTop ? home.split('/').pop() : 'all projects'}
            onBack={goBack}
            onOpenFolder={goToFolder}
            onOpenProject={openProject}
            onLoad={load}
            onArchive={archiveProject}
          />
        )}
        {!project && archive.syncedAt && (
          <BrowseView
            projects={projects}
            root={archive.driveFolder}
            folder={folder}
            options={options}
            onOpenFolder={goToFolder}
            onOpenProject={openProject}
            onLoad={load}
          />
        )}
        {!archive.syncedAt && !running && (
          <p className="projects-page__empty">
            {archive.connected
              ? 'Sync the drive to list its projects. Nothing on it will be changed.'
              : 'Plug in your drive, then sync it to list its projects.'}
          </p>
        )}
      </main>
      {choice && <LoadModal {...choice} onClose={() => setChoice(null)} onLoaded={refresh} onArchive={archiveProject} />}
    </>
  )
}

export default ProjectsPage

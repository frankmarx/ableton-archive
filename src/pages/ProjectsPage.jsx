import { useState } from 'react'
import AppHeader from '../components/layout/AppHeader.jsx'
import BrowseView from '../components/projects/BrowseView.jsx'
import DriveFolder from '../components/projects/DriveFolder.jsx'
import DriveNotices from '../components/projects/DriveNotices.jsx'
import DriveStatus from '../components/projects/DriveStatus.jsx'
import Loading from '../components/layout/Loading.jsx'
import LoadModal from '../components/load/LoadModal.jsx'
import Notice from '../components/layout/Notice.jsx'
import ProgressBar from '../components/layout/ProgressBar.jsx'
import ProjectView from '../components/projects/ProjectView.jsx'
import { useArchive } from '../hooks/useArchive.js'
import { usePlace } from '../hooks/usePlace.js'
import { useSavedChoice } from '../hooks/useSavedChoice.js'
import { useSync } from '../hooks/useSync.js'
import { setArchived } from '../services/archive.js'
import { landing, parentOf } from '../utils/directories.js'
import { count, formatDate } from '../utils/format.js'
import './ProjectsPage.css'

const NONE = []

// The whole app: browsing the drive, one project's page, and the modal that
// loads a set or a whole project.
function ProjectsPage() {
  const { archive, error, refresh } = useArchive()
  const { job, running, error: syncError, sync } = useSync(archive?.job, refresh)
  const { folder, projectId, openFolder, openProject } = usePlace()
  const [view, setView] = useSavedChoice('view', ['directories', 'all'])
  const [layout, setLayout] = useSavedChoice('layout', ['cards', 'rows'])
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('newest')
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
    setView('directories')
    setSearch('')
    openFolder(path)
  }

  function switchList() {
    setWantArchived(!showArchived)
    setSearch('')
    openFolder('')
  }

  const options = {
    search,
    onSearch: setSearch,
    sort,
    onSort: setSort,
    view,
    onView: setView,
    layout,
    onLayout: setLayout,
  }
  // The project's directory, unless it's the top one or you came from All.
  const home = project && view === 'directories' ? parentOf(project.folder) : ''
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
            <DriveFolder folder={archive.driveFolder} onChanged={refresh} />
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

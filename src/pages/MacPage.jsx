import { useState } from 'react'
import AppHeader from '../components/layout/AppHeader.jsx'
import BrowseView from '../components/projects/BrowseView.jsx'
import CopyComparison from '../components/mac/CopyComparison.jsx'
import DriveStatus from '../components/projects/DriveStatus.jsx'
import FolderSetting from '../components/projects/FolderSetting.jsx'
import Loading from '../components/layout/Loading.jsx'
import LoadModal from '../components/load/LoadModal.jsx'
import MacNotices from '../components/mac/MacNotices.jsx'
import Notice from '../components/layout/Notice.jsx'
import PlaceTabs from '../components/layout/PlaceTabs.jsx'
import ProjectOrigin from '../components/mac/ProjectOrigin.jsx'
import ProjectView from '../components/projects/ProjectView.jsx'
import { useArchive } from '../hooks/useArchive.js'
import { useBrowseOptions } from '../hooks/useBrowseOptions.js'
import { getMac, saveCleanFolder, saveMacFolder } from '../services/archive.js'
import { backupState } from '../utils/backup.js'
import { landing, parentOf } from '../utils/directories.js'
import { count } from '../utils/format.js'
import './ProjectsPage.css'

// "On My Mac": the projects folder on this Mac, what's backed up in the clean
// folder on the drive, and sending projects there.
function MacPage({ place }) {
  const { where, folder, projectId, openFolder, openProject, openPlace } = place
  const { archive: mac, error, refresh } = useArchive(getMac)
  const options = useBrowseOptions()
  const [choice, setChoice] = useState(null)
  const tabs = <PlaceTabs where={where} onOpen={openPlace} />

  if (!mac) {
    return (
      <>
        <AppHeader>{tabs}</AppHeader>
        {error ? (
          <main className="container projects-page">
            <Notice tone="warning" title="Can't reach the app">
              {error}
            </Notice>
          </main>
        ) : (
          <Loading label="Loading projects" fill />
        )}
      </>
    )
  }

  const { projects } = mac
  const project = projects.find((entry) => entry.id === projectId)
  const sets = projects.reduce((sum, entry) => sum + entry.sets.length, 0)
  const waiting = projects.filter((entry) => !['done', null].includes(backupState(entry))).length
  const send = (from, set) => setChoice({ project: from, set })
  const update = (from, copy) => setChoice({ project: from, set: from.sets.find((entry) => entry.id === copy.setId), copy })

  function goToFolder(path) {
    options.onView('directories')
    options.onSearch('')
    openFolder(path)
  }

  const pick = (save) => async (path) => {
    await save(path)
    await refresh()
  }

  const home = project && options.view === 'directories' ? parentOf(project.folder) : ''
  const isTop = home === landing(projects, '')

  return (
    <>
      <AppHeader>
        {tabs}
        <DriveStatus connected={mac.drivePluggedIn} />
      </AppHeader>
      <main className="container projects-page">
        {!project && (
          <div className="projects-page__head">
            <h1 className="projects-page__title">Projects on your Mac</h1>
            <p className="projects-page__count">
              {count(projects.length, 'project')} with {count(sets, 'set')}.{' '}
              {mac.connected && projects.length > 0 && (waiting ? `${waiting} not fully backed up.` : 'All backed up.')}
            </p>
            <FolderSetting
              label="Clean folder on the drive"
              folder={mac.cleanFolder}
              placeholder="/Volumes/My Drive/Clean Projects"
              hint="The full path of a new or empty folder on the drive. If it doesn't exist yet, it's made for you."
              onSave={pick(saveCleanFolder)}
            />
            <FolderSetting
              label="Projects folder on your Mac"
              folder={mac.macFolder}
              hint="Projects in the old folder stay where they are."
              onSave={pick(saveMacFolder)}
            />
          </div>
        )}
        <MacNotices mac={mac} error={error} />

        {project && (
          <ProjectView
            key={project.id}
            project={project}
            projects={projects}
            root={mac.macFolder}
            back={home && !isTop ? home.split('/').pop() : 'all projects'}
            facts={<ProjectOrigin origin={project.origin} />}
            onBack={() => openFolder(isTop ? '' : home)}
            onOpenFolder={goToFolder}
            onOpenProject={openProject}
            onLoad={send}
          >
            {project.copies?.map((copy) => (
              <CopyComparison key={copy.folder} project={project} copy={copy} list={mac} onUpdate={update} />
            ))}
          </ProjectView>
        )}
        {!project && projects.length > 0 && (
          <BrowseView
            projects={projects}
            root={mac.macFolder}
            folder={folder}
            options={options}
            onOpenFolder={goToFolder}
            onOpenProject={openProject}
            onLoad={send}
          />
        )}
        {projects.length === 0 && <p className="projects-page__empty">There are no projects in {mac.macFolder} yet. Load one from the drive to start.</p>}
      </main>
      {choice && <LoadModal {...choice} onClose={() => setChoice(null)} onLoaded={refresh} />}
    </>
  )
}

export default MacPage

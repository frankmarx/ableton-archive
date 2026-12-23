import { useDeferredValue, useMemo } from 'react'
import CardGrid from './CardGrid.jsx'
import FolderRows from './FolderRows.jsx'
import PathBar from './PathBar.jsx'
import ProjectFilters from './ProjectFilters.jsx'
import ProjectList from './ProjectList.jsx'
import { landing, openDirectory, within } from '../../utils/directories.js'
import { searchProjects, sortDirectories } from '../../utils/projectList.js'

// The drive or the Mac, one directory at a time or every project at once, as cards or
// rows. In a directory, a search covers everything below it.
function BrowseView({ projects, root, folder, options, onOpenFolder, onOpenProject, onLoad }) {
  const { search, sort, view, layout } = options
  const query = useDeferredValue(search)
  const byDirectory = view === 'directories'
  const directory = useMemo(() => openDirectory(projects, byDirectory ? folder : ''), [projects, byDirectory, folder])

  const searching = query.trim() !== ''
  const found = useMemo(() => {
    const shown = !byDirectory ? projects : searching ? within(projects, directory.path) : directory.projects
    return searchProjects(shown, query, sort)
  }, [projects, byDirectory, searching, directory, query, sort])
  const directories = byDirectory && !searching ? sortDirectories(directory.directories, sort) : []

  const name = directory.path.split('/').pop()
  const searchLabel = byDirectory && folder ? `Search in ${name}` : 'Search projects, sets, tracks or plugins'
  const contents = { directories, found, onOpenFolder, onOpenProject }

  return (
    <>
      <ProjectFilters {...options} searchLabel={searchLabel} />
      {byDirectory && <PathBar root={root} path={directory.path} isHere={(path) => landing(projects, path) === directory.path} onOpen={onOpenFolder} />}
      {directories.length + found.length === 0 && (
        <p className="projects-page__empty">
          {searching ? `Nothing matches "${query}". Try part of a set, track or plugin name.` : 'There are no projects in this folder anymore.'}
        </p>
      )}
      {layout === 'cards' && <CardGrid {...contents} />}
      {layout === 'rows' && (byDirectory ? <FolderRows {...contents} /> : <ProjectList found={found} onLoad={onLoad} />)}
    </>
  )
}

export default BrowseView

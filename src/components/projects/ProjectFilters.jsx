import IconPill from '../forms/IconPill.jsx'
import SegmentedControl from '../forms/SegmentedControl.jsx'
import { CardsIcon, FoldersIcon, ListIcon, ProjectsIcon } from './ViewIcons.jsx'
import { SORTS } from '../../utils/projectList.js'
import './ProjectFilters.css'

const LAYOUTS = [
  { value: 'cards', label: 'Show as cards', icon: <CardsIcon /> },
  { value: 'rows', label: 'Show as a list', icon: <ListIcon /> },
]
const VIEWS = [
  { value: 'directories', label: 'Show folders', icon: <FoldersIcon /> },
  { value: 'all', label: 'Show all projects', icon: <ProjectsIcon /> },
]

// Search and sort, then how the drive is shown: as cards or a list, and by
// folder or all projects at once.
function ProjectFilters({ search, onSearch, searchLabel, sort, onSort, view, onView, layout, onLayout }) {
  return (
    <div className="project-filters">
      <input
        type="search"
        className="field-input"
        placeholder={searchLabel}
        aria-label={searchLabel}
        value={search}
        onChange={(event) => onSearch(event.target.value)}
      />
      <SegmentedControl label="Sort by" options={SORTS} value={sort} onChange={onSort} />
      <IconPill
        groups={[
          { label: 'Show as', options: LAYOUTS, value: layout, onChange: onLayout },
          { label: 'Show', options: VIEWS, value: view, onChange: onView },
        ]}
      />
    </div>
  )
}

export default ProjectFilters

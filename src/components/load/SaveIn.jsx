import { useRef } from 'react'
import FolderWindow from './FolderWindow.jsx'
import IconPill from '../forms/IconPill.jsx'
import { CardsIcon, ListIcon } from '../projects/ViewIcons.jsx'
import { useSavedChoice } from '../../hooks/useSavedChoice.js'
import { splitAddress, toAddress, upFrom } from '../../utils/saveAddress.js'
import './save-in.css'

const LAYOUTS = [
  { value: 'cards', label: 'Show as cards', icon: <CardsIcon /> },
  { value: 'rows', label: 'Show as a list', icon: <ListIcon /> },
]

// Where the project goes on the Mac: click through the folders, or type in
// the address bar. A name after the last slash makes a new folder.
//   address  see utils/saveAddress.js
function SaveIn({ root, folders, address, problem, onAddress }) {
  const [layout, setLayout] = useSavedChoice('saveLayout', ['cards', 'rows'])
  const { at, name } = splitAddress(address)
  const inputRef = useRef(null)

  // After a click, the cursor waits at the end for a new folder's name.
  function goTo(next) {
    onAddress(next)
    inputRef.current.focus()
  }

  return (
    <section className="save-in" aria-label="Save in">
      <div className="save-in__top">
        <h3>Save in</h3>
        <IconPill groups={[{ label: 'Show folders as', options: LAYOUTS, value: layout, onChange: setLayout }]} />
      </div>
      <div className="save-in__bar">
        <button type="button" className="save-in__up" aria-label="Up one folder" title="Up one folder" disabled={address === ''} onClick={() => goTo(upFrom(address))}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 19V5M5.5 11.5L12 5l6.5 6.5" />
          </svg>
        </button>
        <label className={problem ? 'save-in__address save-in__address--problem' : 'save-in__address'} title={`${root}/${address}`}>
          <span>{root.split('/').pop()}/</span>
          <input
            ref={inputRef}
            aria-label="Folder to save in"
            aria-invalid={Boolean(problem)}
            placeholder="New folder name"
            autoComplete="off"
            spellCheck={false}
            value={address}
            onChange={(event) => onAddress(toAddress(event.target.value, root))}
          />
        </label>
      </div>
      <FolderWindow folders={folders} at={at} layout={layout} onOpen={(path) => goTo(`${path}/`)} />
      <p className={problem ? 'save-in__hint save-in__hint--problem' : 'save-in__hint'} role="status">
        {problem || (name ? `Makes a new folder called ${name}.` : 'To make a new folder, type its name after the last slash.')}
      </p>
    </section>
  )
}

export default SaveIn

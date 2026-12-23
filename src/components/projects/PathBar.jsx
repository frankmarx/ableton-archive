import './PathBar.css'

// Where you are on the drive or the Mac. Every folder above is a link to it.
//   root  the drive folder, or the Mac's projects folder
//   path  a folder inside it, or '' for the top
//   isHere(path)  opening that folder would land right back here, because
//                 it only holds this one, so it isn't a link
function PathBar({ root, path, isHere = () => false, onOpen }) {
  const parts = path ? path.split('/') : []
  const crumbs = [{ name: root, path: '' }, ...parts.map((name, i) => ({ name, path: parts.slice(0, i + 1).join('/') }))]

  return (
    <nav className="path-bar" aria-label="Location">
      <ol>
        {crumbs.map((crumb, i) => (
          <li key={crumb.path}>
            {i === crumbs.length - 1 && <span aria-current="location">{crumb.name}</span>}
            {i < crumbs.length - 1 && isHere(crumb.path) && crumb.name}
            {i < crumbs.length - 1 && !isHere(crumb.path) && (
              <button type="button" className="path-bar__link" onClick={() => onOpen(crumb.path)}>
                {crumb.name}
              </button>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

export default PathBar

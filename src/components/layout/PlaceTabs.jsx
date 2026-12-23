import './PlaceTabs.css'

const PLACES = [
  { value: 'drive', label: 'On the drive', short: 'Drive' },
  { value: 'mac', label: 'On My Mac', short: 'My Mac' },
]

// Header: switches between the drive's projects and the Mac's.
function PlaceTabs({ where, onOpen }) {
  return (
    <nav className="place-tabs" aria-label="Where to look">
      {PLACES.map((place) => (
        <button
          key={place.value}
          type="button"
          className="place-tabs__tab"
          aria-label={place.label}
          aria-current={where === place.value ? 'page' : undefined}
          onClick={() => onOpen(place.value)}
        >
          <span className="place-tabs__long">{place.label}</span>
          <span className="place-tabs__short">{place.short}</span>
        </button>
      ))}
    </nav>
  )
}

export default PlaceTabs

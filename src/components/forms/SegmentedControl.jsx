import './segmented-control.css'

// A row of equal buttons where exactly one is picked: this set or the
// whole project in LoadChoice. options: [{ value, label }].
function SegmentedControl({ label, options, value, onChange }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((option) => {
        const active = value === option.value
        return (
          <button
            key={option.value}
            type="button"
            className={active ? 'segmented__option segmented__option--active' : 'segmented__option'}
            aria-pressed={active}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

export default SegmentedControl

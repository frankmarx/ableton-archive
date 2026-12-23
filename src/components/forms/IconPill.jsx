import './IconPill.css'

// Groups of icon buttons in one pill, a line between groups, like Finder's
// view buttons. One choice per group; hovering an icon says what it does.
//   groups  [{ label, value, onChange, options: [{ value, label, icon }] }]
function IconPill({ groups }) {
  return (
    <div className="icon-pill">
      {groups.map((group) => (
        <div key={group.label} className="icon-pill__group" role="group" aria-label={group.label}>
          {group.options.map((option) => (
            <button
              key={option.value}
              type="button"
              className="icon-pill__button"
              aria-pressed={group.value === option.value}
              aria-label={option.label}
              onClick={() => group.onChange(option.value)}
            >
              {option.icon}
              <span className="icon-pill__tip" aria-hidden="true">
                {option.label}
              </span>
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}

export default IconPill

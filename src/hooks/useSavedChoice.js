import { useState } from 'react'

// A setting that's remembered between visits (directories or all, cards or
// rows). Anything saved that isn't one of `options` is ignored.
export function useSavedChoice(key, options) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key)
      return options.includes(saved) ? saved : options[0]
    } catch {
      return options[0]
    }
  })

  function choose(next) {
    setValue(next)
    try {
      localStorage.setItem(key, next)
    } catch {
      // Private windows can refuse; the choice still works until reload.
    }
  }

  return [value, choose]
}

// Display formatting shared across the app.

// "1.7 GB", "56 MB", counted the way Finder does.
export function fileSize(bytes) {
  if (bytes >= 1e9) return `${(bytes / 1e9).toFixed(1)} GB`
  if (bytes >= 1e6) return `${Math.round(bytes / 1e6)} MB`
  return `${Math.max(1, Math.round(bytes / 1e3))} KB`
}

// "Dec 14, 2026"
export const formatDate = (when) =>
  new Date(when).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

// "1 set", "4 sets"
export const count = (number, word) => `${number.toLocaleString('en-US')} ${word}${number === 1 ? '' : 's'}`

// "Dec 14, 2026, 3:05 PM", for telling two saves apart
export const formatDateTime = (when) =>
  new Date(when).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })

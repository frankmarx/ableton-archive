import { useState } from 'react'
import { useSavedChoice } from './useSavedChoice.js'

// Search, sort and layout, for BrowseView. The layout is remembered, and
// shared by both views.
export function useBrowseOptions() {
  const [view, onView] = useSavedChoice('view', ['directories', 'all'])
  const [layout, onLayout] = useSavedChoice('layout', ['cards', 'rows'])
  const [search, onSearch] = useState('')
  const [sort, onSort] = useState('newest')
  return { search, onSearch, sort, onSort, view, onView, layout, onLayout }
}

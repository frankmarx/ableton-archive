import { useEffect, useLayoutEffect, useState } from 'react'

// Where you are in the app, kept in the address (#/in/<folder> or
// #/project/<id>, and the same after #/mac for On My Mac) so the browser's Back button works and a reload stays put.
// Going back also returns to the same spot in the list.

function readPlace() {
  const parts = window.location.hash.split('/').slice(1)
  const where = parts[0] === 'mac' ? 'mac' : 'drive'
  const [kind, ...rest] = where === 'mac' ? parts.slice(1) : parts
  let value = ''
  try {
    value = decodeURIComponent(rest.join('/'))
  } catch {
    // A mangled address: start from the top.
  }
  return { where, projectId: kind === 'project' ? value : '', folder: kind === 'in' ? value : '' }
}

const spots = new Map()

export function usePlace() {
  const [place, setPlace] = useState(readPlace)

  useEffect(() => {
    window.history.scrollRestoration = 'manual'
    const onHash = () => setPlace(readPlace())
    const onScroll = () => spots.set(window.location.hash, window.scrollY)
    window.addEventListener('hashchange', onHash)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  useLayoutEffect(() => {
    window.scrollTo(0, spots.get(window.location.hash) ?? 0)
  }, [place])

  const go = (hash) => {
    spots.delete(hash)
    window.location.hash = hash
  }

  const start = place.where === 'mac' ? '#/mac' : '#'

  return {
    ...place,
    openPlace: (where) => go(where === 'mac' ? '#/mac' : '#/'),
    openFolder: (folder) => go(folder ? `${start}/in/${encodeURIComponent(folder)}` : `${start}/`),
    openProject: (id) => go(`${start}/project/${id}`),
  }
}

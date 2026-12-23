import { useEffect, useLayoutEffect, useState } from 'react'

// Where you are in the app, kept in the address (#/in/<folder> or
// #/project/<id>) so the browser's Back button works and a reload stays put.
// Going back also returns to the same spot in the list.

function readPlace() {
  const [, kind, ...rest] = window.location.hash.split('/')
  let value = ''
  try {
    value = decodeURIComponent(rest.join('/'))
  } catch {
    // A mangled address: start from the top.
  }
  return kind === 'project' ? { projectId: value, folder: '' } : { projectId: '', folder: kind === 'in' ? value : '' }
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

  return {
    ...place,
    openFolder: (folder) => go(folder ? `#/in/${encodeURIComponent(folder)}` : '#/'),
    openProject: (id) => go(`#/project/${id}`),
  }
}

import { useEffect, useRef, useState } from 'react'
import { audioUrl } from '../../services/archive.js'

// Plays one loaded sample. Only one plays at a time: the parent holds which
// (`playing`), and this stops when it isn't the one.
function PlayButton({ file, label, playing, onPlaying }) {
  const audioRef = useRef(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!playing) audioRef.current?.pause()
  }, [playing])

  useEffect(() => () => audioRef.current?.pause(), [])

  async function toggle() {
    if (playing) {
      onPlaying('')
      return
    }
    if (!audioRef.current) {
      audioRef.current = new Audio(audioUrl(file))
      audioRef.current.onended = () => onPlaying('')
    }
    setFailed(false)
    onPlaying(file)
    audioRef.current.currentTime = 0
    try {
      await audioRef.current.play()
    } catch (error) {
      // AbortError = stopped before it began.
      if (error.name === 'AbortError') return
      setFailed(true)
      onPlaying('')
    }
  }

  return (
    <button
      type="button"
      className="play-button"
      onClick={toggle}
      aria-label={`${playing ? 'Stop' : 'Play'} ${label}`}
      title={failed ? "This file can't be played here" : undefined}
      disabled={failed}
    >
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        {playing ? <rect x="6" y="6" width="12" height="12" rx="1.5" /> : <path d="M8 5.5v13a1 1 0 0 0 1.54.84l10-6.5a1 1 0 0 0 0-1.68l-10-6.5A1 1 0 0 0 8 5.5z" />}
      </svg>
    </button>
  )
}

export default PlayButton

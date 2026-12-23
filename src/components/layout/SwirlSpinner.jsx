import { useRef } from 'react'
import { useSwirlSpinner } from '../../hooks/useSwirlSpinner.js'
import './SwirlSpinner.css'

// Loading spinner: a single point runs the logo's
// looping swirl and leaves a trail that thins out behind it.
function SwirlSpinner() {
  const canvasRef = useRef(null)
  useSwirlSpinner(canvasRef)
  return <canvas ref={canvasRef} className="swirl-spinner" aria-hidden="true" />
}

export default SwirlSpinner

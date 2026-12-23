import { useEffect } from 'react'
import { swirlPoint } from '../utils/swirl.js'

const SIZE = 64 // drawing units; the canvas scales them to its CSS size
const PATH = { center: 32, radius: 22, loopRadius: 4.2, loopsPerLap: 15 }
const TRAIL = 0.65 // how much of a lap the trail covers
const STEPS = 220 // trail pieces
const HEAD = 3.2 // stroke width at the head
const TAIL = 0.3 // stroke width at the tail end
const LAP_MS = 3600 // time for the head to go once round (slower when the user asks for less motion)

// Draws the swirl spinner on a canvas: one point runs the looping path and
// leaves a trail that thins out behind it. Color comes from the canvas's CSS
// `color`. Stops drawing when the component unmounts.
export function useSwirlSpinner(canvasRef) {
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const ctx = canvas.getContext('2d')
    const scale = (canvas.clientWidth * (window.devicePixelRatio || 1)) / SIZE
    canvas.width = canvas.height = Math.round(SIZE * scale)
    const color = getComputedStyle(canvas).color
    const slow = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const lapMs = slow ? LAP_MS * 3 : LAP_MS
    let frame = 0

    const draw = (now) => {
      const head = now / lapMs
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      ctx.clearRect(0, 0, SIZE, SIZE)
      ctx.strokeStyle = color
      ctx.lineCap = 'round'
      let prev = swirlPoint(head - TRAIL, PATH)
      for (let i = 1; i <= STEPS; i += 1) {
        const share = i / STEPS // 0 at the tail, 1 at the head
        const next = swirlPoint(head - TRAIL * (1 - share), PATH)
        ctx.lineWidth = TAIL + (HEAD - TAIL) * share ** 1.6
        ctx.beginPath()
        ctx.moveTo(prev[0], prev[1])
        ctx.lineTo(next[0], next[1])
        ctx.stroke()
        prev = next
      }
      frame = requestAnimationFrame(draw)
    }

    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [canvasRef])
}

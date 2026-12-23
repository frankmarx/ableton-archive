// The looping path Charon traces around Pluto as the pair travels: a point
// circling a center that itself moves along a big circle. With a whole
// number of loops per lap the path closes, so a point can run it forever.
// u is the position in laps (any number; 1 = once round). SVG/canvas
// coordinates, y down; a growing u moves clockwise round the ring while the
// point swirls counter-clockwise through its small loops.
export function swirlPoint(u, { center, radius, loopRadius, loopsPerLap }) {
  const a = 2 * Math.PI * u
  const phase = -a * loopsPerLap
  const [nx, ny] = [Math.cos(a), Math.sin(a)]
  const [tx, ty] = [-Math.sin(a), Math.cos(a)]
  return [
    center + radius * nx + loopRadius * (Math.cos(phase) * nx + Math.sin(phase) * tx),
    center + radius * ny + loopRadius * (Math.cos(phase) * ny + Math.sin(phase) * ty),
  ]
}

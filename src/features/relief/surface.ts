import { POINTS_PER_ROW } from './relief'

export interface Facet {
  /** Índice del punto superior izquierdo. */
  index: number
  points: { x: number; y: number }[]
  center: { x: number; y: number }
  /** Altura media de la celda, en cm respecto al promedio. */
  height: number
}

/**
 * Proyecta la malla de alturas en perspectiva isométrica. Devuelve las celdas ordenadas
 * de atrás hacia adelante para pintarlas en ese orden.
 */
export function projectSurface(heights: number[], azimuthDeg: number, width: number, canvasHeight: number): Facet[] {
  const columns = POINTS_PER_ROW
  const rows = Math.floor(heights.length / columns)
  if (rows < 2) return []

  const angle = (azimuthDeg * Math.PI) / 180
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]
  const peak = heights.reduce((max, height) => Math.max(max, Math.abs(height)), 0.1)
  const relief = canvasHeight * 0.17
  const diagonal = Math.hypot(columns - 1, rows - 1)
  const cell = Math.min((width - 24) / diagonal, (canvasHeight - relief * 2 - 16) / (diagonal * 0.52))

  const vertices = heights.slice(0, rows * columns).map((height, index) => {
    const x = (index % columns) - (columns - 1) / 2
    const y = Math.floor(index / columns) - (rows - 1) / 2
    const depth = x * sin + y * cos
    return {
      x: width / 2 + (x * cos - y * sin) * cell,
      y: canvasHeight / 2 + depth * cell * 0.52 - (height / peak) * relief,
      depth,
    }
  })

  const facets: (Facet & { depth: number })[] = []
  for (let row = 0; row < rows - 1; row++) {
    for (let column = 0; column < columns - 1; column++) {
      const index = row * columns + column
      const corners = [index, index + 1, index + columns + 1, index + columns]
      const points = corners.map((corner) => vertices[corner]!)
      const mean = (pick: (corner: number) => number) => corners.reduce((sum, corner) => sum + pick(corner), 0) / 4
      facets.push({
        index,
        points,
        center: { x: mean((corner) => vertices[corner]!.x), y: mean((corner) => vertices[corner]!.y) },
        height: mean((corner) => heights[corner]!),
        depth: mean((corner) => vertices[corner]!.depth),
      })
    }
  }
  return facets.sort((a, b) => a.depth - b.depth)
}

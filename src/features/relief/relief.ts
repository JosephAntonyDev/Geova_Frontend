/** Cada fila del barrido tiene diez puntos, igual que en la versión original. */
export const POINTS_PER_ROW = 10

export interface ReliefStats {
  count: number
  meanCm: number
  /** Punto más alto respecto al promedio (cm, positivo) */
  highest: number
  /** Punto más hondo respecto al promedio (cm, negativo) */
  lowest: number
  span: number
}

/**
 * El sensor mide la distancia hacia el suelo: más distancia significa más hondo.
 * La altura se expresa respecto al promedio del barrido.
 */
export function toHeights(points: number[]) {
  const mean = points.reduce((sum, point) => sum + point, 0) / (points.length || 1)
  return { mean, heights: points.map((point) => mean - point) }
}

export function reliefStats(points: number[]): ReliefStats | null {
  if (!points.length) return null
  const { mean, heights } = toHeights(points)
  const highest = heights.reduce((max, height) => Math.max(max, height), -Infinity)
  const lowest = heights.reduce((min, height) => Math.min(min, height), Infinity)
  return { count: points.length, meanCm: mean, highest, lowest, span: highest - lowest }
}

import type { Project, Side } from '@/features/projects/types'

const opposite: Record<Side, Side> = { north: 'south', south: 'north', east: 'west', west: 'east' }
const base: Record<Side, number> = { north: 6.84, south: 6.51, east: 4.92, west: 5.17 }

/**
 * Distancia hacia la que «apunta» el equipo simulado. Se apoya en los lados ya medidos
 * para que el terreno de ejemplo siempre cierre.
 */
export function targetDistance(project: Project, side: Side, dual: boolean, secondHalf: boolean) {
  const known = (wanted: Side) => project.readings.find((reading) => reading.side === wanted)?.distanceM
  let total: number
  if (project.shape === 'triangle') {
    const others = project.readings.filter((reading) => reading.side !== side).map((reading) => reading.distanceM)
    total = others.length === 2 ? Math.hypot(others[0]!, others[1]!) * 0.94 : (others[0] ?? base[side]) * 0.97
  } else {
    total = (known(opposite[side]) ?? base[side]) * 0.965
  }
  total = Math.min(total, dual ? 15 : 7.8)
  return dual ? total * (secondHalf ? 0.46 : 0.54) : total
}

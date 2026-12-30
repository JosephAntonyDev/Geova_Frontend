import {
  buildPlan,
  canClose,
  oppositeSide,
  sidesOf,
  type Lengths,
  type LotShape,
  type Side,
} from '@/components/site-plan/geometry'

/** Punto sobre el suelo, en metros: x hacia el este, z hacia el sur. */
export interface Spot {
  x: number
  z: number
}

export interface Lot {
  shape: LotShape
  /** Un vértice por lindero, en el orden de `sidesOf`: cada lado va de su vértice al siguiente. */
  corners: Spot[]
  /** Del centro al vértice más lejano. */
  radius: number
  /** Mitad del ancho y del largo de la caja que lo contiene. */
  half: Spot
}

/** Medidas de un terreno que aún no tiene ninguna lectura. */
const BASE: Record<LotShape, Record<Side, number>> = {
  quad: { north: 6.84, east: 4.92, south: 6.51, west: 5.17 },
  triangle: { north: 6.9, east: 5.6, south: 7.4, west: 0 },
}

/**
 * Lo que mide «de verdad» cada lindero del terreno simulado. Respeta las lecturas que ya existen y
 * completa el resto para que la figura siempre cierre, así repetir un lado mal medido la corrige.
 */
export function trueLengths(shape: LotShape, measured: Lengths): Lengths {
  const sides = sidesOf(shape)
  const known = sides.flatMap((side) => measured[side] ?? [])
  const longest = Math.max(...known)

  const lengths = sides.map((side) => {
    const own = measured[side]
    if (own) return own
    if (shape === 'quad') {
      const across = measured[oppositeSide[side]]
      return across ? across * 0.965 : BASE.quad[side]
    }
    if (known.length === 2) return Math.hypot(known[0]!, known[1]!) * 0.94
    return known.length === 1 ? longest * (side === 'east' ? 0.82 : 1.04) : BASE.triangle[side]
  })

  if (!canClose(lengths)) {
    const worst = lengths.indexOf(Math.max(...lengths))
    const rest = lengths.reduce((sum, length, index) => (index === worst ? sum : sum + length), 0)
    lengths[worst] = rest * 0.62
  }
  return Object.fromEntries(sides.map((side, index) => [side, lengths[index]]))
}

/** Coloca el terreno en el mundo, centrado en el origen. */
export function buildLot(shape: LotShape, measured: Lengths): Lot {
  const points = buildPlan(shape, trueLengths(shape, measured)).edges.map((edge) => edge.from)
  const middle = (values: number[]) => (Math.min(...values) + Math.max(...values)) / 2
  const [cx, cy] = [middle(points.map((point) => point.x)), middle(points.map((point) => point.y))]
  const corners = points.map(({ x, y }) => ({ x: x - cx, z: y - cy }))
  return {
    shape,
    corners,
    radius: Math.max(...corners.map(({ x, z }) => Math.hypot(x, z))),
    half: {
      x: Math.max(...corners.map(({ x }) => Math.abs(x))),
      z: Math.max(...corners.map(({ z }) => Math.abs(z))),
    },
  }
}

export interface Aim {
  side: Side
  dual: boolean
  secondHalf: boolean
}

export interface Station {
  /** Dónde se pone el equipo. */
  at: Spot
  /** Dónde está el jalón. */
  target: Spot
  yaw: number
  distance: number
}

/** 0 mira al norte y crece hacia la izquierda, igual que la rotación en Y de three.js. */
export const yawTo = (from: Spot, to: Spot) => Math.atan2(from.x - to.x, from.z - to.z)

/** Simple: de esquina a esquina. Dual: desde la mitad, primero hacia un extremo y luego al otro. */
export function stationFor(lot: Lot, { side, dual, secondHalf }: Aim): Station {
  const index = sidesOf(lot.shape).indexOf(side)
  const from = lot.corners[index]!
  const to = lot.corners[(index + 1) % lot.corners.length]!
  const at = dual ? { x: (from.x + to.x) / 2, z: (from.z + to.z) / 2 } : from
  const target = secondHalf ? from : to
  return { at, target, yaw: yawTo(at, target), distance: Math.hypot(target.x - at.x, target.z - at.z) }
}

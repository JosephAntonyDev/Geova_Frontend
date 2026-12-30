export type LotShape = 'quad' | 'triangle'
export type Side = 'north' | 'east' | 'south' | 'west'

export interface Point {
  x: number
  y: number
}

export interface PlanEdge {
  side: Side
  from: Point
  to: Point
  /** Longitud medida; null si ese lado aún no tiene lectura. */
  length: number | null
}

export interface Plan {
  edges: PlanEdge[]
  measured: number
  total: number
  /** Todos los lados medidos y la figura cierra. */
  complete: boolean
  /** Todos los lados medidos, pero con esas longitudes el polígono no puede cerrar. */
  broken: boolean
  /** m², solo cuando el polígono está completo. */
  area: number | null
  perimeter: number | null
}

const QUAD: Side[] = ['north', 'east', 'south', 'west']
const TRIANGLE: Side[] = ['north', 'east', 'south']

export function sidesOf(shape: LotShape): Side[] {
  return shape === 'triangle' ? TRIANGLE : QUAD
}

const QUAD_LABELS: Record<Side, string> = { north: 'Norte', east: 'Este', south: 'Sur', west: 'Oeste' }
const TRIANGLE_LABELS: Record<Side, string> = { north: 'Lado A', east: 'Lado B', south: 'Lado C', west: '' }

export function sideLabel(side: Side, shape: LotShape) {
  return shape === 'triangle' ? TRIANGLE_LABELS[side] : QUAD_LABELS[side]
}

export type Lengths = Partial<Record<Side, number>>

export const oppositeSide: Record<Side, Side> = { north: 'south', south: 'north', east: 'west', west: 'east' }
const clampCos = (value: number) => Math.min(1, Math.max(-1, value))

/** Un polígono solo cierra si ningún lado es mayor o igual que la suma del resto. */
export function canClose(lengths: number[]) {
  const total = lengths.reduce((sum, length) => sum + length, 0)
  return lengths.every((length) => length > 0 && length < total - length)
}

/**
 * Cuatro longitudes no definen un único cuadrilátero. Usamos el cíclico (inscrito en
 * un círculo), que es el de área máxima y cuya área es exactamente la fórmula de
 * Brahmagupta: así el dibujo y los m² que se muestran siempre coinciden.
 */
function quadVertices(a: number, b: number, c: number, d: number): Point[] {
  const angleNW = Math.acos(clampCos((a * a + d * d - b * b - c * c) / (2 * (a * d + b * c))))
  const angleNE = Math.acos(clampCos((a * a + b * b - c * c - d * d) / (2 * (a * b + c * d))))
  return [
    { x: 0, y: 0 },
    { x: a, y: 0 },
    { x: a - b * Math.cos(angleNE), y: b * Math.sin(angleNE) },
    { x: d * Math.cos(angleNW), y: d * Math.sin(angleNW) },
  ]
}

/** Triángulo por sus tres lados: A es el superior, B baja por la derecha y C regresa. */
function triangleVertices(a: number, b: number, c: number): Point[] {
  const angle = Math.acos(clampCos((a * a + c * c - b * b) / (2 * a * c)))
  return [
    { x: 0, y: 0 },
    { x: a, y: 0 },
    { x: c * Math.cos(angle), y: c * Math.sin(angle) },
  ]
}

export function polygonArea(points: Point[]) {
  return Math.abs(
    points.reduce((sum, point, index) => {
      const next = points[(index + 1) % points.length]!
      return sum + point.x * next.y - next.x * point.y
    }, 0) / 2,
  )
}

/** Construye el croquis con lo que haya: los lados sin medir se estiman a partir de los demás. */
export function buildPlan(shape: LotShape, lengths: Lengths): Plan {
  const sides = sidesOf(shape)
  const known = sides.map((side) => lengths[side]).filter((length): length is number => !!length)
  const measured = known.length
  const allMeasured = measured === sides.length
  const closes = canClose(known)
  const complete = allMeasured && closes

  const average = measured ? known.reduce((sum, length) => sum + length, 0) / measured : 1
  const nominal: Record<Side, number> =
    measured === 0 ? { north: 1.4, south: 1.4, east: 1, west: 1 } : { north: average, south: average, east: average, west: average }

  let resolved = sides.map((side) => lengths[side] || (shape === 'quad' && lengths[oppositeSide[side]]) || nominal[side])
  // Con lados imposibles se dibuja una figura neutra; el aviso lo da `broken`.
  if (!canClose(resolved)) resolved = sides.map(() => average)

  const [a = 1, b = 1, c = 1, d = 1] = resolved
  const points = shape === 'triangle' ? triangleVertices(a, b, c) : quadVertices(a, b, c, d)

  return {
    edges: sides.map((side, index) => ({
      side,
      from: points[index]!,
      to: points[(index + 1) % points.length]!,
      length: lengths[side] ?? null,
    })),
    measured,
    total: sides.length,
    complete,
    broken: allMeasured && !closes,
    area: complete ? polygonArea(points) : null,
    perimeter: complete ? known.reduce((sum, length) => sum + length, 0) : null,
  }
}

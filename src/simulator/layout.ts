import type { Ground } from './ground'
import type { Lot, Spot } from './lot'
import type { Post, Solid } from './solids'

export type Finish =
  | 'block'
  | 'concrete'
  | 'wood'
  | 'steel'
  | 'glass'
  | 'sack'
  | 'black'
  | 'ochre'
  | 'teal'
  | 'white'
  | 'brick'

/** Una pieza de la obra: se dibuja con su acabado y, si es sólida, detiene al láser y a quien camina. */
export interface Piece extends Solid {
  finish: Finish
}

export interface Layout {
  pieces: Piece[]
  posts: Post[]
  /** Barras verticales de varilla que salen de cada castillo. */
  rebar: { x: number; z: number; from: number; to: number }[]
  piles: (Spot & { radius: number; height: number; kind: 'gravel' | 'sand' })[]
  barrels: Spot[]
  cones: Spot[]
  mixer: Spot & { yaw: number }
  sign: Spot & { yaw: number }
  truck: Spot & { yaw: number }
  poles: Spot[]
  workers: (Spot & { yaw: number; action: 'Interact' | 'Idle' })[]
}

interface Opening {
  /** Metros desde el inicio del muro. */
  at: number
  width: number
  /** Altura del antepecho; 0 es una puerta. */
  sill: number
  lintel: number
}

const WALL = 0.15

/** Muro recto entre dos puntos, partido en cajas alrededor de sus vanos. */
function wall(from: Spot, to: Spot, base: number, height: number, finish: Finish, openings: Opening[] = [], thickness = WALL): Piece[] {
  const length = Math.hypot(to.x - from.x, to.z - from.z)
  const unit = { x: (to.x - from.x) / length, z: (to.z - from.z) / length }
  const yaw = Math.atan2(-unit.z, unit.x)
  const part = (start: number, end: number, bottom: number, top: number): Piece => ({
    x: from.x + (unit.x * (start + end)) / 2,
    z: from.z + (unit.z * (start + end)) / 2,
    width: end - start,
    depth: thickness,
    bottom: base + bottom,
    top: base + top,
    yaw,
    finish,
  })
  const pieces: Piece[] = []
  let cursor = 0
  for (const { at, width, sill, lintel } of openings) {
    pieces.push(part(cursor, at, 0, height))
    if (sill > 0) pieces.push(part(at, at + width, 0, sill))
    if (lintel < height) pieces.push(part(at, at + width, lintel, height))
    cursor = at + width
  }
  pieces.push(part(cursor, length, 0, height))
  return pieces.filter((piece) => piece.width > 0.02)
}

const box = (
  x: number,
  z: number,
  width: number,
  depth: number,
  bottom: number,
  top: number,
  finish: Finish,
  yaw = 0,
): Piece => ({ x, z, width, depth, bottom, top, finish, yaw })

/** Casa en obra negra: muros de block, castillos, media losa y el segundo piso a medias. */
function houseInProgress(x: number, z: number, layout: Layout) {
  const [w, d, h] = [8.4, 7, 2.5]
  const [x0, x1, z0, z1] = [x, x + w, z - d / 2, z + d / 2]
  const window = (at: number, width = 1.4): Opening => ({ at, width, sill: 0.95, lintel: 2.05 })
  layout.pieces.push(
    box(x + w / 2, z, w + 0.7, d + 0.7, -0.4, 0.12, 'concrete'),
    ...wall({ x: x0, z: z0 }, { x: x0, z: z1 }, 0.1, h, 'block', [window(0.9), { at: 3, width: 1, sill: 0, lintel: 2.1 }, window(4.8, 1.3)]),
    ...wall({ x: x0, z: z0 }, { x: x1, z: z0 }, 0.1, h, 'block', [window(1.4), window(5.2, 1.8)]),
    ...wall({ x: x1, z: z0 }, { x: x1, z: z1 }, 0.1, h, 'block'),
    ...wall({ x: x0, z: z1 }, { x: x1, z: z1 }, 0.1, h, 'block', [window(3.2, 1.8)]),
    ...wall({ x: x + 4.4, z: z0 }, { x: x + 4.4, z: z1 }, 0.1, h, 'block', [{ at: 2.6, width: 1, sill: 0, lintel: 2.1 }]),
    // Losa y lo que ya se levantó del segundo piso
    box(x + w / 2 + 0.05, z, w + 0.5, d + 0.5, h + 0.1, h + 0.27, 'concrete'),
    ...wall({ x: x0 + 3, z: z0 }, { x: x1, z: z0 }, h + 0.27, 1.6, 'block', [{ at: 1.4, width: 1.6, sill: 0.9, lintel: 1.6 }]),
    ...wall({ x: x1, z: z0 }, { x: x1, z: z1 }, h + 0.27, 2.2, 'block'),
    ...wall({ x: x0 + 3, z: z0 }, { x: x0 + 3, z: z0 + 3.4 }, h + 0.27, 1, 'block'),
    ...wall({ x: x0 + 5.6, z: z1 }, { x: x1, z: z1 }, h + 0.27, 1.4, 'block'),
  )
  for (const [cx, cz] of [
    [x0, z0],
    [x0, z0 + 2.75],
    [x0, z1],
    [x + 4.4, z0],
    [x + 4.4, z1],
    [x1, z0],
    [x1, z1],
  ] as const) {
    layout.pieces.push(box(cx, cz, 0.22, 0.22, 0.1, h + 0.3, 'concrete'))
    layout.rebar.push({ x: cx, z: cz, from: h + 0.2, to: h + 1.15 })
  }

  // Andamio frente a la fachada, con su tablón
  const front = x0 - 0.95
  for (const ax of [front - 0.35, front + 0.35])
    for (const az of [z0 + 0.4, z0 + 2.5]) layout.pieces.push(box(ax, az, 0.05, 0.05, -0.1, 3.4, 'steel'))
  for (const az of [z0 + 0.4, z0 + 2.5])
    for (const y of [0.5, 1.05, 1.6, 2.15, 2.9]) layout.pieces.push(box(front, az, 0.7, 0.035, y, y + 0.035, 'steel'))
  for (const ax of [front - 0.35, front + 0.35])
    for (const y of [1.6, 2.9]) layout.pieces.push(box(ax, z0 + 1.45, 0.035, 2.1, y, y + 0.035, 'steel'))
  layout.pieces.push(box(front, z0 + 1.45, 0.62, 2.3, 1.64, 1.69, 'wood'))
}

/** Casa habitada: aplanado de color, azotea con pretil y tinaco. */
function finishedHouse(x: number, z: number, w: number, d: number, finish: Finish, facing: 1 | -1, layout: Layout, floors = 1) {
  const height = floors * 2.8
  const face = z + (facing * d) / 2
  layout.pieces.push(
    box(x, z, w, d, -0.6, height, finish),
    box(x, z, w + 0.16, d + 0.16, height, height + 0.1, 'white'),
    box(x, z + d / 2, w, 0.14, height + 0.1, height + 0.55, finish),
    box(x, z - d / 2, w, 0.14, height + 0.1, height + 0.55, finish),
    box(x - w / 2, z, 0.14, d, height + 0.1, height + 0.55, finish),
    box(x + w / 2, z, 0.14, d, height + 0.1, height + 0.55, finish),
    box(x, face, w + 0.04, 0.08, -0.3, 0.45, 'concrete'),
  )
  for (let floor = 0; floor < floors; floor++) {
    const y = floor * 2.8
    for (const side of [-1, 1]) {
      const wx = x + side * w * 0.27
      layout.pieces.push(
        box(wx, face, 1.7, 0.1, y + 0.9, y + 2.15, 'white'),
        box(wx, face + facing * 0.03, 1.5, 0.1, y + 1, y + 2.05, 'glass'),
        box(wx, face + facing * 0.05, 0.05, 0.1, y + 1, y + 2.05, 'white'),
      )
    }
    if (floor === 0) layout.pieces.push(box(x, face + facing * 0.02, 0.95, 0.1, 0, 2.15, 'wood'))
    else layout.pieces.push(box(x, face + facing * 0.5, w * 0.36, 1, y - 0.1, y + 0.05, 'concrete'))
  }
  layout.posts.push({ x: x + w * 0.28, z: z - facing * d * 0.2, radius: 0.55, bottom: height, top: height + 1.5 })
}

/** Todo lo que rodea al terreno, acomodado a partir de su tamaño para que nunca lo invada. */
export function createLayout(lot: Lot, ground: Ground): Layout {
  const { x: hx, z: hz } = lot.half
  const layout: Layout = {
    pieces: [],
    posts: [],
    rebar: [],
    piles: [],
    barrels: [],
    cones: [],
    mixer: { x: hx + 3.5, z: hz + 2.7, yaw: 2.2 },
    sign: { x: -hx + 0.4, z: -hz - 3.4, yaw: Math.PI },
    truck: { x: -hx - 3.5, z: ground.streetZ + 1.5, yaw: Math.PI / 2 },
    poles: [-26, -7, 12, 31].map((x) => ({ x: x + hx, z: ground.streetZ + 3.7 })),
    workers: [],
  }

  houseInProgress(hx + 5.2, -0.6, layout)
  finishedHouse(-hx * 0.3 - 1.5, hz + 8.4, 8, 6.4, 'ochre', -1, layout)
  finishedHouse(hx + 9, hz + 11, 7, 6.5, 'teal', -1, layout, 2)
  const across = ground.streetZ - 8.6
  finishedHouse(-hx - 9, across, 9, 7, 'white', 1, layout, 2)
  finishedHouse(hx * 0.2, across - 0.6, 8, 6, 'brick', 1, layout)
  finishedHouse(hx + 11, across, 9, 7, 'ochre', 1, layout, 2)

  // Barda de colindancia al sur: sin terminar en un extremo, para que se note que es obra
  const south = lot.corners[2]!
  const west = lot.corners[3] ?? lot.corners[0]!
  const barda = Math.max(south.z, west.z) + 1.05
  const [left, right] = [-hx - 1.4, hx + 1.4]
  const third = (right - left) / 3
  for (const [index, height] of [1.95, 1.95, 1.15].entries()) {
    const from = { x: left + third * index, z: barda }
    layout.pieces.push(...wall(from, { x: from.x + third, z: barda }, -0.15, height + 0.15, 'block'))
    layout.pieces.push(box(from.x, barda, 0.2, 0.2, -0.15, 2.1, 'concrete'))
    layout.rebar.push({ x: from.x, z: barda, from: 2, to: 2.75 })
  }
  layout.pieces.push(box(right, barda, 0.2, 0.2, -0.15, 2.1, 'concrete'))
  layout.rebar.push({ x: right, z: barda, from: 2, to: 2.75 })

  // Banqueta
  layout.pieces.push(box(0, ground.streetZ + 3.7, 90, 1.3, -0.4, 0.08, 'concrete'))

  // Material de obra al poniente
  const yard = -hx - 3
  layout.pieces.push(
    box(yard - 0.4, hz * 0.55 + 0.9, 1.2, 1, 0, 0.12, 'wood', 0.12),
    box(yard - 0.4, hz * 0.55 + 0.9, 1.2, 0.8, 0.12, 1.12, 'block', 0.12),
    box(yard + 0.2, hz * 0.55 + 2.7, 1.1, 0.9, 0, 0.12, 'wood', -0.25),
    box(yard + 0.2, hz * 0.55 + 2.7, 1, 0.8, 0.12, 0.3, 'sack', -0.25),
    box(yard + 0.17, hz * 0.55 + 2.71, 0.95, 0.76, 0.32, 0.5, 'sack', -0.21),
    box(yard + 0.22, hz * 0.55 + 2.69, 0.96, 0.78, 0.52, 0.7, 'sack', -0.28),
    // Tablones apilados junto a la obra
    box(hx + 3.2, -hz - 1.6, 2.8, 0.3, 0.02, 0.1, 'wood', 0.3),
    box(hx + 3.25, -hz - 1.55, 2.7, 0.28, 0.11, 0.19, 'wood', 0.36),
    box(hx + 3.15, -hz - 1.5, 2.75, 0.3, 0.2, 0.28, 'wood', 0.27),
  )
  layout.piles.push(
    { x: yard - 3.6, z: hz * 0.5 + 2.4, radius: 1.9, height: 1.25, kind: 'gravel' },
    { x: hx + 4.8, z: hz + 4.9, radius: 1.5, height: 0.95, kind: 'sand' },
  )
  layout.barrels.push({ x: hx + 1.9, z: hz + 1.9 }, { x: hx + 2.55, z: hz + 2 }, { x: yard + 1.3, z: hz * 0.55 + 1.4 })
  layout.cones.push(
    { x: -hx - 1.2, z: -hz - 3.9 },
    { x: 0.6, z: -hz - 4.1 },
    { x: hx + 1.3, z: -hz - 3.8 },
    { x: ground.mound.x + 3.4, z: ground.mound.z - 1.4 },
  )
  layout.workers.push(
    { x: hx + 4.5, z: 1.9, yaw: Math.PI / 2, action: 'Interact' },
    { x: yard - 1.5, z: hz * 0.55 + 1.2, yaw: -1.3, action: 'Idle' },
  )

  layout.posts.push(
    ...layout.piles.map(({ x, z, radius, height }) => ({ x, z, radius: radius * 0.72, bottom: -0.5, top: height * 0.7 })),
    ...layout.barrels.map(({ x, z }) => ({ x, z, radius: 0.29, bottom: -0.2, top: 0.9 })),
    ...layout.poles.map(({ x, z }) => ({ x, z, radius: 0.14, bottom: -0.5, top: 8.5 })),
    ...layout.workers.map(({ x, z }) => ({ x, z, radius: 0.25, bottom: 0, top: 1.75 })),
    { x: layout.mixer.x, z: layout.mixer.z, radius: 0.55, bottom: 0, top: 1.4 },
  )
  return layout
}

/** Lo que detiene al láser aunque se dibuje con su propio modelo. */
export const hiddenSolids = ({ truck, sign }: Layout): Solid[] => [
  { ...truck, width: 1.9, depth: 4.9, bottom: 0.2, top: 1.75, yaw: truck.yaw },
  { ...sign, width: 2, depth: 0.08, bottom: 0.7, top: 2, yaw: sign.yaw },
]

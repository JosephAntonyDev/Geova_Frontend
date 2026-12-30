import type { Lot, Spot } from './lot'

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
export const lerp = (a: number, b: number, amount: number) => a + (b - a) * amount
export function smoothstep(from: number, to: number, value: number) {
  const t = clamp01((value - from) / (to - from))
  return t * t * (3 - 2 * t)
}

/** Azar con semilla: el terreno sale igual cada vez que se abre. */
export function hash(x: number, z: number) {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453
  return n - Math.floor(n)
}

function noise(x: number, z: number) {
  const [ix, iz] = [Math.floor(x), Math.floor(z)]
  const [u, v] = [smoothstep(0, 1, x - ix), smoothstep(0, 1, z - iz)]
  return lerp(lerp(hash(ix, iz), hash(ix + 1, iz), u), lerp(hash(ix, iz + 1), hash(ix + 1, iz + 1), u), v)
}

/** Ruido suave entre −1 y 1. */
const rolling = (x: number, z: number) => (noise(x, z) * 0.65 + noise(x * 2.3 + 9, z * 2.3) * 0.35) * 2 - 1

export interface Ground {
  height: (x: number, z: number) => number
  /** 0 es tierra pelada, 1 es pasto. */
  grass: (x: number, z: number) => number
  streetZ: number
  mound: Spot
}

const STREET_HALF = 3
const MOUND = { height: 1.5, radius: 3 }

export function createGround(lot: Lot): Ground {
  const streetZ = -(lot.half.z + 8.5)
  const mound = { x: -(lot.half.x + 5.6), z: -(lot.half.z * 0.35 + 1.4) }

  /** Metros que faltan para llegar al terreno; 0 si ya se está adentro. */
  const outside = (x: number, z: number) =>
    Math.hypot(Math.max(0, Math.abs(x) - lot.half.x), Math.max(0, Math.abs(z) - lot.half.z))

  return {
    streetZ,
    mound,
    height(x, z) {
      // Casi plano donde se mide, ondulado alrededor y con cerros al fondo.
      const uneven = lerp(0.045, 0.3, smoothstep(2, 14, outside(x, z)))
      let height = rolling(x * 0.17 + 4, z * 0.17) * uneven
      const away = Math.hypot(x, z)
      if (away > 34) height += smoothstep(36, 125, away) * (noise(x * 0.021 + 7, z * 0.021 + 3) * 26 + 3)

      const pile = Math.hypot(x - mound.x, z - mound.z) / MOUND.radius
      if (pile < 1) height += MOUND.height * (1 - pile * pile) ** 2 * (0.92 + 0.16 * noise(x * 1.7, z * 1.7))

      const road = Math.abs(z - streetZ)
      return lerp(height, -0.05, smoothstep(STREET_HALF + 3.2, STREET_HALF + 1.4, road))
    },
    grass(x, z) {
      const worn = smoothstep(0.8, 7, outside(x, z))
      const pile = smoothstep(MOUND.radius * 0.8, MOUND.radius * 1.35, Math.hypot(x - mound.x, z - mound.z))
      return clamp01(worn * pile * (0.62 + rolling(x * 0.24, z * 0.24) * 0.85))
    },
  }
}

/** Metros de calle a cada lado de su eje. */
export const streetHalf = STREET_HALF

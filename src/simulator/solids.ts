import type { Spot } from './lot'

/** Caja apoyada en el suelo y girada sobre su eje vertical. Es lo que se ve y contra lo que se choca. */
export interface Solid extends Spot {
  width: number
  depth: number
  bottom: number
  top: number
  yaw?: number
}

/** Cosas redondas: jalón, tambos, montones. */
export interface Post extends Spot {
  radius: number
  bottom: number
  top: number
}

export interface Ray {
  x: number
  y: number
  z: number
  dx: number
  dy: number
  dz: number
}

export const rayFrom = (x: number, y: number, z: number, yaw: number, pitch: number): Ray => ({
  x,
  y,
  z,
  dx: -Math.sin(yaw) * Math.cos(pitch),
  dy: Math.sin(pitch),
  dz: -Math.cos(yaw) * Math.cos(pitch),
})

/** Recorta el rayo contra una pareja de planos paralelos. */
function slab(origin: number, direction: number, min: number, max: number, span: [number, number]) {
  if (Math.abs(direction) < 1e-9) return origin >= min && origin <= max
  const a = (min - origin) / direction
  const b = (max - origin) / direction
  span[0] = Math.max(span[0], Math.min(a, b))
  span[1] = Math.min(span[1], Math.max(a, b))
  return span[0] <= span[1]
}

export function hitSolid(ray: Ray, solid: Solid): number | null {
  const [cos, sin] = [Math.cos(solid.yaw ?? 0), Math.sin(solid.yaw ?? 0)]
  const [ox, oz] = [ray.x - solid.x, ray.z - solid.z]
  const span: [number, number] = [0, Infinity]
  const hit =
    slab(ox * cos - oz * sin, ray.dx * cos - ray.dz * sin, -solid.width / 2, solid.width / 2, span) &&
    slab(ox * sin + oz * cos, ray.dx * sin + ray.dz * cos, -solid.depth / 2, solid.depth / 2, span) &&
    slab(ray.y, ray.dy, solid.bottom, solid.top, span)
  return hit ? span[0] : null
}

export function hitPost(ray: Ray, post: Post): number | null {
  const [ox, oz] = [ray.x - post.x, ray.z - post.z]
  const a = ray.dx ** 2 + ray.dz ** 2
  if (a < 1e-9) return null
  const b = ox * ray.dx + oz * ray.dz
  const disc = b * b - a * (ox * ox + oz * oz - post.radius ** 2)
  if (disc < 0) return null
  const t = (-b - Math.sqrt(disc)) / a
  const y = ray.y + ray.dy * t
  return t > 0 && y >= post.bottom && y <= post.top ? t : null
}

/** Avanza por el rayo hasta que cruza el suelo y afina el punto por bisección. */
export function hitGround(ray: Ray, height: (x: number, z: number) => number, max: number): number | null {
  const below = (t: number) => ray.y + ray.dy * t < height(ray.x + ray.dx * t, ray.z + ray.dz * t)
  let previous = 0
  for (let t = 0.3; t < max; t += 0.25 + t * 0.03) {
    if (below(t)) {
      let [low, high] = [previous, t]
      for (let step = 0; step < 7; step++) {
        const middle = (low + high) / 2
        if (below(middle)) high = middle
        else low = middle
      }
      return high
    }
    previous = t
  }
  return null
}

/** Saca a quien camina de adentro de un muro, por el lado más cercano. */
export function pushOut(spot: Spot, radius: number, solids: Solid[], posts: Post[]): Spot {
  let { x, z } = spot
  for (const solid of solids) {
    if (solid.bottom > 1.2 || solid.top < 0.25) continue
    const [cos, sin] = [Math.cos(solid.yaw ?? 0), Math.sin(solid.yaw ?? 0)]
    const [lx, lz] = [(x - solid.x) * cos - (z - solid.z) * sin, (x - solid.x) * sin + (z - solid.z) * cos]
    const [reachX, reachZ] = [solid.width / 2 + radius, solid.depth / 2 + radius]
    if (Math.abs(lx) >= reachX || Math.abs(lz) >= reachZ) continue
    const alongX = reachX - Math.abs(lx) < reachZ - Math.abs(lz)
    const nx = alongX ? Math.sign(lx || 1) * reachX : lx
    const nz = alongX ? lz : Math.sign(lz || 1) * reachZ
    x = solid.x + nx * cos + nz * sin
    z = solid.z - nx * sin + nz * cos
  }
  for (const post of posts) {
    const reach = post.radius + radius
    const away = Math.hypot(x - post.x, z - post.z)
    if (away >= reach || away < 1e-6) continue
    x = post.x + ((x - post.x) / away) * reach
    z = post.z + ((z - post.z) / away) * reach
  }
  return { x, z }
}

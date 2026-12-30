import type { Lengths, LotShape } from '@/components/site-plan/geometry'
import { createGround, lerp, smoothstep, type Ground } from './ground'
import { createLayout, hiddenSolids, type Layout } from './layout'
import { buildLot, stationFor, type Aim, type Lot, type Spot, type Station } from './lot'
import { hitGround, hitPost, hitSolid, pushOut, rayFrom, type Solid } from './solids'

/** Altura del lente sobre el suelo. */
export const HEAD_HEIGHT = 1.45
/** Alcance del TF-Luna. */
export const LASER_RANGE = 8

const TARGET = { radius: 0.17, half: 0.24 }
const BODY = 0.34
const FAR = 60

export interface Laser extends Spot {
  y: number
  distance: number
  hit: 'target' | 'solid' | 'ground' | 'none'
}

/** Qué le falta a la persona para poder capturar. */
export type Hint = 'busy' | 'walk' | 'left' | 'right' | 'up' | 'down' | 'range' | 'ready'

/** Teclas o botones oprimidos: cada eje va de −1 a 1. */
export interface Controls {
  forward: number
  strafe: number
  turn: number
  run: boolean
}

interface Flight {
  from: Spot & { yaw: number; pitch: number }
  turn: number
  elapsed: number
  seconds: number
}

const wrap = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle))
const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value))
const approach = (value: number, goal: number, rate: number, dt: number) => lerp(value, goal, 1 - Math.exp(-rate * dt))
const DEG = 180 / Math.PI

/**
 * El terreno simulado y el equipo que se mueve en él. No sabe dibujar: solo calcula dónde está el
 * equipo, a qué le pega el láser y cuánto se inclina. De aquí sale lo que «leen» los sensores.
 */
export class SiteSim {
  readonly lot: Lot
  readonly ground: Ground
  readonly layout: Layout
  readonly controls: Controls = { forward: 0, strafe: 0, turn: 0, run: false }

  x = 0
  z = 0
  /** Suelo bajo el equipo, suavizado para que no brinque al caminar. */
  floor = 0
  yaw = 0
  pitch = 0
  /** Desnivel lateral y frontal del tripié, en grados. */
  roll = 0
  lean = 0
  /** Metros por segundo, para el balanceo al caminar. */
  speed = 0
  /** Dónde están el punto de medición y el jalón, se esté midiendo o no. */
  stand: Station
  /** Hay un lindero en curso. */
  measuring = false
  laser: Laser = { x: 0, y: 0, z: 0, distance: 0, hit: 'none' }
  hint: Hint = 'busy'

  private readonly solids: Solid[]
  private velocity = { forward: 0, strafe: 0, turn: 0 }
  private held = 0
  /** Si lo último que hizo la persona la acercó al punto o al jalón. */
  private homing = { spot: true, aim: true }
  private flight: Flight | null = null
  private time = 0
  private readonly watchers = new Set<() => void>()
  private readonly painters = new Set<(dt: number) => void>()

  constructor(shape: LotShape, measured: Lengths) {
    this.lot = buildLot(shape, measured)
    this.ground = createGround(this.lot)
    this.layout = createLayout(this.lot, this.ground)
    this.solids = [...this.layout.pieces, ...hiddenSolids(this.layout)]
    this.stand = stationFor(this.lot, { side: 'north', dual: false, secondHalf: false })
    this.place(true)
  }

  /** Avisa cuando cambia `hint`; las posiciones se leen en cada cuadro. */
  subscribe = (notify: () => void) => {
    this.watchers.add(notify)
    return () => void this.watchers.delete(notify)
  }

  getHint = () => this.hint

  get traveling() {
    return !!this.flight
  }

  /** Segundos que dura el traslado en curso. */
  get travelTime() {
    return this.flight?.seconds ?? 0
  }

  /** Altura absoluta del lente; la mira del jalón se ajusta a la altura de la estación. */
  get headY() {
    return this.floor + HEAD_HEIGHT
  }

  get targetY() {
    return this.ground.height(this.stand.at.x, this.stand.at.z) + HEAD_HEIGHT
  }

  /** Elige el lindero y lleva el equipo a su punto. */
  aimAt(aim: Aim | null, instant = false) {
    const previous = this.stand.target
    this.measuring = !!aim
    if (aim) this.stand = stationFor(this.lot, aim)
    const { target } = this.stand
    // Quien sostiene el jalón también tiene que llegar a la siguiente esquina
    this.place(instant, Math.hypot(target.x - previous.x, target.z - previous.z) / 4.5)
  }

  /** Regresa el equipo al punto de medición, mirando al jalón. */
  place(instant = false, atLeast = 0) {
    this.homing = { spot: true, aim: true }
    const station = this.stand
    const turn = wrap(station.yaw - this.yaw)
    const distance = Math.hypot(station.at.x - this.x, station.at.z - this.z)
    if (instant) {
      Object.assign(this, { x: station.at.x, z: station.at.z, yaw: station.yaw, pitch: 0, flight: null })
      this.floor = this.ground.height(this.x, this.z)
    } else if (distance > 0.02 || Math.abs(turn) > 0.004 || Math.abs(this.pitch) > 0.004) {
      const seconds = Math.min(2, Math.max(atLeast, 0.45 + distance * 0.16 + Math.abs(turn) * 0.22))
      this.flight = { from: { x: this.x, z: this.z, yaw: this.yaw, pitch: this.pitch }, turn, elapsed: 0, seconds }
    }
    this.velocity = { forward: 0, strafe: 0, turn: 0 }
    this.step(0)
  }

  /** Mirar arrastrando, en radianes. */
  look(yaw: number, pitch: number) {
    this.flight = null
    const before = this.aimError()
    this.yaw = wrap(this.yaw + yaw)
    this.pitch = clamp(this.pitch + pitch, 1.1)
    this.homing.aim = this.aimError() < before
  }

  /** Dibujar es cosa de quien se suscribe aquí: la medición funciona igual sin 3D. */
  onFrame = (paint: (dt: number) => void) => {
    this.painters.add(paint)
    return () => void this.painters.delete(paint)
  }

  advance(dt: number) {
    this.step(dt)
    this.painters.forEach((paint) => paint(dt))
  }

  /** Lo que alcanzan a leer los sensores en este momento. */
  sense = () => {
    const { laser, roll, lean, hint } = this
    const inRange = laser.hit !== 'none' && laser.distance <= LASER_RANGE
    return {
      distanceM: inRange ? laser.distance : 0,
      onTarget: hint === 'ready' || hint === 'range',
      // El desnivel frontal solo cuenta cuando es notorio, para no hacer saltar el signo
      inclinationDeg: Math.sign(roll || 1) * Math.hypot(roll, Math.max(0, Math.abs(lean) - 4)),
    }
  }

  step(dt: number) {
    this.time += dt
    if (this.controls.forward || this.controls.strafe || this.controls.turn) this.flight = null
    if (this.flight) this.fly(this.flight, dt)
    else this.walk(dt)

    const floor = this.ground.height(this.x, this.z)
    this.floor = dt ? approach(this.floor, floor, 14, dt) : this.floor
    this.settle(dt)
    this.laser = this.cast()

    const hint = this.nextHint()
    if (hint !== this.hint) {
      this.hint = hint
      this.watchers.forEach((notify) => notify())
    }
  }

  private fly(flight: Flight, dt: number) {
    const station = this.stand
    flight.elapsed += dt
    const t = Math.min(1, flight.elapsed / flight.seconds)
    const eased = smoothstep(0, 1, t)
    const [x, z] = [lerp(flight.from.x, station.at.x, eased), lerp(flight.from.z, station.at.z, eased)]
    this.speed = dt ? Math.min(3, Math.hypot(x - this.x, z - this.z) / dt) : 0
    this.x = x
    this.z = z
    this.yaw = wrap(flight.from.yaw + flight.turn * eased)
    this.pitch = lerp(flight.from.pitch, 0, eased)
    if (t === 1) this.flight = null
  }

  private walk(dt: number) {
    const { controls, velocity } = this
    if (!dt) return
    // Un toque corto gira apenas; al dejar oprimido acelera. Así se puede apuntar fino.
    this.held = controls.turn ? this.held + dt : 0
    const turnSpeed = lerp(0.4, 1.35, smoothstep(0.15, 0.9, this.held))
    const pace = controls.run ? 4 : 2
    velocity.turn = approach(velocity.turn, controls.turn * turnSpeed, 16, dt)
    velocity.forward = approach(velocity.forward, controls.forward * pace, 9, dt)
    velocity.strafe = approach(velocity.strafe, controls.strafe * pace * 0.8, 9, dt)

    const before = { spot: this.offset(), aim: this.aimError() }
    this.yaw = wrap(this.yaw + velocity.turn * dt)
    const [sin, cos] = [Math.sin(this.yaw), Math.cos(this.yaw)]
    const step = {
      x: this.x + (-sin * velocity.forward + cos * velocity.strafe) * dt,
      z: this.z + (-cos * velocity.forward - sin * velocity.strafe) * dt,
    }
    const free = pushOut(step, BODY, this.solids, this.layout.posts)
    const limit = this.lot.radius + 13
    const away = Math.hypot(free.x, free.z)
    const inside = away > limit ? { x: (free.x / away) * limit, z: (free.z / away) * limit } : free
    this.speed = Math.hypot(inside.x - this.x, inside.z - this.z) / dt
    this.x = inside.x
    this.z = inside.z
    if (controls.forward || controls.strafe) this.homing.spot = this.offset() < before.spot
    if (controls.turn) this.homing.aim = this.aimError() < before.aim
    this.assist(dt)
  }

  /** Ayuda al soltar, solo a quien venía acercándose: termina de llevar el equipo a su punto y la mira al jalón. */
  private assist(dt: number) {
    const { stand: station, controls, homing } = this
    const gap = this.offset()
    if (homing.spot && !controls.forward && !controls.strafe && gap < 0.45) {
      this.x = approach(this.x, station.at.x, 7, dt)
      this.z = approach(this.z, station.at.z, 7, dt)
    }
    if (homing.aim && !controls.turn && gap < 0.45) {
      const yaw = wrap(station.yaw - this.yaw)
      if (Math.abs(yaw) < 0.075 && Math.abs(this.pitch) < 0.09) {
        this.yaw = wrap(this.yaw + yaw * (1 - Math.exp(-6 * dt)))
        this.pitch = approach(this.pitch, 0, 6, dt)
      }
    }
  }

  /** El tripié se inclina con la pendiente donde está parado, y se mece un poco al moverlo. */
  private settle(dt: number) {
    const reach = 0.42
    const [sin, cos] = [Math.sin(this.yaw), Math.cos(this.yaw)]
    const height = (dx: number, dz: number) => this.ground.height(this.x + dx, this.z + dz)
    const side = Math.atan2(height(cos * reach, -sin * reach) - height(-cos * reach, sin * reach), reach * 2) * DEG
    const front = Math.atan2(height(-sin * reach, -cos * reach) - height(sin * reach, cos * reach), reach * 2) * DEG
    const sway = Math.min(1, this.speed / 2) * 2.2 * Math.sin(this.time * 8.5)
    const breath = 0.35 * Math.sin(this.time * 0.9) + 0.18 * Math.sin(this.time * 2.3 + 1)
    this.roll = dt ? approach(this.roll, side + sway + breath, 7, dt) : this.roll
    this.lean = dt ? approach(this.lean, front, 7, dt) : this.lean
  }

  /** Qué tan lejos del jalón apunta, en radianes. */
  private aimError() {
    return Math.hypot(wrap(this.stand.yaw - this.yaw), this.pitch)
  }

  /** Metros entre el equipo y su punto de medición. */
  private offset() {
    return Math.hypot(this.stand.at.x - this.x, this.stand.at.z - this.z)
  }

  private cast(): Laser {
    const ray = rayFrom(this.x, this.headY, this.z, this.yaw, this.pitch)
    const at = (distance: number, hit: Laser['hit']): Laser => ({
      x: ray.x + ray.dx * distance,
      y: ray.y + ray.dy * distance,
      z: ray.z + ray.dz * distance,
      distance,
      hit,
    })
    let nearest = at(FAR, 'none')
    const consider = (distance: number | null, hit: Laser['hit']) => {
      if (distance !== null && distance < nearest.distance) nearest = at(distance, hit)
    }
    for (const solid of this.solids) consider(hitSolid(ray, solid), 'solid')
    for (const post of this.layout.posts) consider(hitPost(ray, post), 'solid')
    consider(hitGround(ray, this.ground.height, nearest.distance), 'ground')

    const { target } = this.stand
    const sight = { ...target, radius: TARGET.radius, bottom: this.targetY - TARGET.half, top: this.targetY + TARGET.half }
    const pole = { ...target, radius: 0.035, bottom: -0.2, top: 2.3 }
    const touches = hitPost(ray, sight)
    if (touches !== null && touches < nearest.distance) {
      // La distancia es al eje del jalón, que es donde está el vértice
      const flat = Math.hypot(target.x - ray.x, target.z - ray.z)
      nearest = at(flat / Math.cos(this.pitch), 'target')
    } else consider(hitPost(ray, pole), 'solid')
    return nearest
  }

  private nextHint(): Hint {
    const { stand, laser } = this
    if (this.flight || !this.measuring) return 'busy'
    if (this.offset() > 0.06) return 'walk'
    if (laser.hit === 'target') return laser.distance > LASER_RANGE ? 'range' : 'ready'
    const yaw = wrap(stand.yaw - this.yaw)
    if (Math.abs(yaw) > 0.03) return yaw > 0 ? 'left' : 'right'
    return this.pitch > 0 ? 'down' : 'up'
  }
}

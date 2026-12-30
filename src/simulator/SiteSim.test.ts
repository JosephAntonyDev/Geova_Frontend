import { describe, expect, it } from 'vitest'
import { canClose, sidesOf, type Lengths, type LotShape } from '@/components/site-plan/geometry'
import { MAX_INCLINATION } from '@/features/measure/rules'
import { trueLengths } from './lot'
import { SiteInput } from './input'
import { LASER_RANGE, SiteSim } from './SiteSim'

const LOTS: [string, LotShape, Lengths][] = [
  ['sin medir', 'quad', {}],
  ['triángulo sin medir', 'triangle', {}],
  ['chico', 'quad', { north: 2.1, east: 1.6, south: 2, west: 1.7 }],
  ['a medias', 'quad', { north: 7.42, east: 5.1 }],
  ['angosto', 'quad', { north: 3, east: 15.5, south: 3.2, west: 15 }],
  ['grande', 'quad', { north: 15.2, east: 14.1, south: 15.8, west: 13.6 }],
  ['triángulo grande', 'triangle', { north: 14, east: 11, south: 15 }],
  ['no cierra', 'quad', { north: 30, east: 2, south: 3, west: 4 }],
]

const run = (sim: SiteSim, seconds: number) => {
  for (let time = 0; time < seconds; time += 1 / 60) sim.step(1 / 60)
}

describe('trueLengths', () => {
  it.each(LOTS)('siempre cierra: %s', (_, shape, measured) => {
    const lengths = Object.values(trueLengths(shape, measured))
    expect(lengths).toHaveLength(sidesOf(shape).length)
    expect(canClose(lengths)).toBe(true)
  })

  it('respeta lo ya medido', () => {
    expect(trueLengths('quad', { north: 7.42, east: 5.1 })).toMatchObject({ north: 7.42, east: 5.1 })
  })
})

describe('SiteSim', () => {
  it.each(LOTS)('en cada lindero el láser llega libre al jalón y mide bien: %s', (_, shape, measured) => {
    const sim = new SiteSim(shape, measured)
    const truth = trueLengths(shape, measured)
    for (const side of sidesOf(shape)) {
      let total = 0
      for (const secondHalf of [false, true]) {
        sim.aimAt({ side, dual: true, secondHalf })
        run(sim, 3)
        expect([side, sim.laser.hit]).toEqual([side, 'target'])
        expect(Math.abs(sim.sense().inclinationDeg)).toBeLessThan(MAX_INCLINATION / 2)
        total += sim.laser.distance
      }
      expect(total).toBeCloseTo(truth[side]!, 1)

      sim.aimAt({ side, dual: false, secondHalf: false })
      run(sim, 3)
      expect(sim.hint).toBe(truth[side]! > LASER_RANGE ? 'range' : 'ready')
    }
  })

  it('fuera de alcance no entrega distancia', () => {
    const sim = new SiteSim('quad', { north: 12, east: 5, south: 12, west: 5 })
    sim.aimAt({ side: 'north', dual: false, secondHalf: false }, true)
    expect(sim.sense()).toMatchObject({ distanceM: 0, onTarget: true })
  })

  it('las flechas mueven y giran el equipo, y «Colocar» lo regresa a su punto', () => {
    const sim = new SiteSim('quad', {})
    const input = new SiteInput(sim)
    sim.aimAt({ side: 'north', dual: false, secondHalf: false }, true)
    const start = { x: sim.x, yaw: sim.yaw }
    expect(sim.hint).toBe('ready')

    input.press('ArrowLeft', 'turnLeft')
    run(sim, 1)
    input.release('ArrowLeft')
    expect(sim.yaw).toBeGreaterThan(start.yaw + 0.3)
    expect(sim.hint).toBe('right')
    expect(sim.sense().onTarget).toBe(false)

    input.press('ArrowUp', 'forward')
    run(sim, 1)
    input.release('ArrowUp')
    run(sim, 0.5)
    expect(sim.hint).toBe('walk')

    sim.place()
    run(sim, 3)
    expect(sim.hint).toBe('ready')
    expect(sim.x).toBeCloseTo(start.x, 2)
  })

  it('el imán termina de apuntar a quien se acerca, pero no regresa a quien se aleja', () => {
    const sim = new SiteSim('quad', {})
    const input = new SiteInput(sim)
    sim.aimAt({ side: 'north', dual: false, secondHalf: false }, true)
    input.press('a', 'turnLeft')
    run(sim, 0.12)
    input.release('a')
    run(sim, 2)
    const away = sim.yaw - sim.stand.yaw
    expect(away).toBeGreaterThan(0.015)

    input.press('b', 'turnRight')
    run(sim, 0.03)
    input.release('b')
    run(sim, 2)
    expect(sim.yaw).toBeCloseTo(sim.stand.yaw, 2)
    expect(sim.hint).toBe('ready')
  })

  it('no atraviesa muros ni se sale del terreno simulado', () => {
    const sim = new SiteSim('quad', {})
    const input = new SiteInput(sim)
    sim.aimAt({ side: 'north', dual: false, secondHalf: false }, true)
    input.press('w', 'forward')
    input.press('shift', 'run')
    for (let direction = 0; direction < 16; direction++) {
      sim.aimAt({ side: 'east', dual: false, secondHalf: false }, true)
      sim.look((direction / 16) * Math.PI * 2, 0)
      run(sim, 9)
      expect(Math.hypot(sim.x, sim.z)).toBeLessThanOrEqual(sim.lot.radius + 13.01)
      for (const piece of sim.layout.pieces) {
        if (piece.bottom > 1.2 || piece.top < 0.25 || piece.yaw) continue
        const inside = Math.abs(sim.x - piece.x) < piece.width / 2 && Math.abs(sim.z - piece.z) < piece.depth / 2
        expect(inside).toBe(false)
      }
    }
  })

  it('en el montículo el equipo se desnivela más de lo permitido', () => {
    const sim = new SiteSim('quad', {})
    const { mound } = sim.ground
    Object.assign(sim, { x: mound.x + 1.3, z: mound.z, yaw: 0 })
    run(sim, 1)
    expect(Math.abs(sim.sense().inclinationDeg)).toBeGreaterThan(MAX_INCLINATION)
  })
})

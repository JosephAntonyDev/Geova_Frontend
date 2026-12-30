import { describe, expect, it } from 'vitest'
import { buildPlan, type PlanEdge } from './geometry'

const lengthOf = ({ from, to }: PlanEdge) => Math.hypot(to.x - from.x, to.y - from.y)

describe('buildPlan', () => {
  it('dibuja un rectángulo exacto', () => {
    const plan = buildPlan('quad', { north: 6, east: 4, south: 6, west: 4 })
    expect(plan.complete).toBe(true)
    expect(plan.area).toBeCloseTo(24)
    expect(plan.perimeter).toBeCloseTo(20)
  })

  it('respeta los cuatro lados y coincide con Brahmagupta en un terreno irregular', () => {
    const sides = { north: 7.42, east: 5.1, south: 6.88, west: 5.63 }
    const plan = buildPlan('quad', sides)
    for (const edge of plan.edges) expect(lengthOf(edge)).toBeCloseTo(sides[edge.side], 6)

    const values = Object.values(sides)
    const s = values.reduce((sum, value) => sum + value, 0) / 2
    expect(plan.area).toBeCloseTo(Math.sqrt(values.reduce((product, value) => product * (s - value), 1)), 6)
  })

  it('usa Herón para tres lados', () => {
    const plan = buildPlan('triangle', { north: 3, east: 4, south: 5 })
    expect(plan.area).toBeCloseTo(6)
    expect(plan.edges.map(lengthOf)).toEqual([3, 4, 5].map((value) => expect.closeTo(value, 6)))
  })

  it('avisa cuando los lados no pueden cerrar', () => {
    const plan = buildPlan('quad', { north: 20, east: 2, south: 3, west: 2 })
    expect(plan).toMatchObject({ broken: true, complete: false, area: null })
  })

  it('no da área mientras falten lados', () => {
    const plan = buildPlan('quad', { north: 6, east: 4 })
    expect(plan).toMatchObject({ measured: 2, total: 4, complete: false, broken: false, area: null })
    expect(plan.edges.filter((edge) => edge.length === null).map((edge) => edge.side)).toEqual(['south', 'west'])
  })

  it('tolera un proyecto sin lecturas y longitudes parciales extremas', () => {
    expect(buildPlan('quad', {}).edges).toHaveLength(4)
    for (const edge of buildPlan('triangle', { north: 0.2, east: 8 }).edges) {
      expect(Number.isFinite(lengthOf(edge))).toBe(true)
    }
  })
})

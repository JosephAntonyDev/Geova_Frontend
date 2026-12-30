import { describe, expect, it } from 'vitest'
import { reliefStats, toHeights } from './relief'
import { projectSurface } from './surface'

describe('relieve', () => {
  it('trata la distancia menor como punto más alto', () => {
    const { heights } = toHeights([50, 60, 70])
    expect(heights).toEqual([10, 0, -10])
    expect(reliefStats([50, 60, 70])).toMatchObject({ meanCm: 60, highest: 10, lowest: -10, span: 20 })
  })

  it('no inventa estadísticas sin puntos', () => {
    expect(reliefStats([])).toBeNull()
  })

  it('forma la malla con filas completas y la mantiene dentro del lienzo al girar', () => {
    const heights = Array.from({ length: 57 }, (_, index) => Math.sin(index) * 8)
    for (const azimuth of [0, 45, 133, 270]) {
      const facets = projectSurface(heights, azimuth, 600, 400)
      expect(facets).toHaveLength(9 * 4)
      for (const { x, y } of facets.flatMap((facet) => facet.points)) {
        expect(x).toBeGreaterThanOrEqual(0)
        expect(x).toBeLessThanOrEqual(600)
        expect(y).toBeGreaterThanOrEqual(0)
        expect(y).toBeLessThanOrEqual(400)
      }
    }
  })
})

import { describe, expect, it } from 'vitest'
import { toReading } from './combine'
import type { SensorFrame } from './useSensorFeed'

const frame = (distanceM: number, signal: number, inclinationDeg: number): SensorFrame => ({
  at: 0,
  distanceM,
  signal,
  temperatureC: 28,
  inclinationDeg,
  apertureDeg: 20,
  camera: { resolution: '1080p', quality: 0.9, sharpness: 400, luminosity: 160, reliability: 95, laserDetected: true },
})

describe('toReading', () => {
  it('guarda una lectura simple tal cual', () => {
    const reading = toReading('north', frame(5.126, 9000, 2))
    expect(reading).toMatchObject({ mode: 'simple', distanceM: 5.13, signal: 9000, inclinationDeg: 2 })
    expect(reading.parts).toBeUndefined()
  })

  it('en modo dual suma distancias y promedia lo demás', () => {
    const reading = toReading('east', frame(4.5, 8000, 4), frame(5.25, 10_000, -2))
    expect(reading).toMatchObject({ mode: 'dual', distanceM: 9.75, parts: [5.25, 4.5], signal: 9000, inclinationDeg: 1 })
  })
})

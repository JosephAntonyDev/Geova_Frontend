import type { ReadingInput, Side } from '@/features/projects/types'
import type { SensorFrame } from './useSensorFeed'

const round = (value: number, digits = 2) => +value.toFixed(digits)
const mean = (a: number, b: number) => (a + b) / 2

/**
 * Convierte uno o dos cuadros en una lectura. En modo dual las distancias se suman
 * y el resto de los valores se promedia.
 */
export function toReading(side: Side, frame: SensorFrame, firstHalf?: SensorFrame | null): ReadingInput {
  const other = firstHalf ?? frame
  const average = (pick: (source: SensorFrame) => number, digits?: number) => round(mean(pick(other), pick(frame)), digits)
  const parts = firstHalf && ([round(firstHalf.distanceM), round(frame.distanceM)] as [number, number])
  return {
    side,
    mode: parts ? 'dual' : 'simple',
    distanceM: parts ? round(parts[0] + parts[1]) : round(frame.distanceM),
    ...(parts && { parts }),
    signal: average((source) => source.signal, 0),
    temperatureC: average((source) => source.temperatureC, 1),
    inclinationDeg: average((source) => source.inclinationDeg, 1),
    apertureDeg: average((source) => source.apertureDeg, 1),
    camera: {
      resolution: frame.camera.resolution,
      quality: average((source) => source.camera.quality),
      sharpness: average((source) => source.camera.sharpness, 0),
      luminosity: average((source) => source.camera.luminosity, 0),
      reliability: average((source) => source.camera.reliability, 1),
      laserDetected: other.camera.laserDetected && frame.camera.laserDetected,
    },
  }
}

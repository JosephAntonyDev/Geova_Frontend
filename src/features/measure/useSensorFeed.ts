import { useEffect, useState } from 'react'
// Al conectar las APIs, este es el único import que cambia: '@/services/sensors'
import { subscribeToSensors, type SensorFrame } from '@/mocks/sensors'

export type { SensorFrame }

/** Cuadros que conservan las gráficas en vivo: 12 segundos. */
const HISTORY = 60

export function useSensorFeed(active: boolean, targetM: number) {
  const [frames, setFrames] = useState<SensorFrame[]>([])

  useEffect(() => {
    if (!active) return
    return subscribeToSensors(targetM, (frame) => setFrames((previous) => [...previous.slice(1 - HISTORY), frame]))
  }, [active, targetM])

  return { frame: active ? frames.at(-1) : undefined, frames }
}

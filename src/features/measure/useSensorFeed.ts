import { useEffect, useState } from 'react'
// Al conectar las APIs, este es el único import que cambia: '@/services/sensors'
import { subscribeToSensors, type Sample, type SensorFrame } from '@/mocks/sensors'

export type { SensorFrame }

/** Cuadros que conservan las gráficas en vivo: 12 segundos. */
const HISTORY = 60

/**
 * Cuadros en vivo. `aim` identifica hacia dónde se apunta: al cambiar se pide un cuadro nuevo de
 * inmediato, para que nunca se pueda capturar con la distancia del lindero anterior.
 */
export function useSensorFeed(active: boolean, read: () => Sample, aim: string) {
  const [frames, setFrames] = useState<SensorFrame[]>([])

  useEffect(() => {
    if (!active) return
    return subscribeToSensors(read, (frame) => setFrames((previous) => [...previous.slice(1 - HISTORY), frame]))
  }, [active, read, aim])

  return { frame: active ? frames.at(-1) : undefined, frames }
}

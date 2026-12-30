import { useEffect, useState } from 'react'
// Al conectar las APIs, este es el único import que cambia: '@/services/sensors'
import { subscribeToGround } from '@/mocks/sensors'

/** Acumula puntos del HC-SR04 mientras `active` sea verdadero. */
export function useGroundScan(active: boolean) {
  const [points, setPoints] = useState<number[]>([])

  useEffect(() => {
    if (!active) return
    return subscribeToGround((distance) => setPoints((previous) => [...previous, distance]))
  }, [active])

  return { points, reset: () => setPoints([]) }
}

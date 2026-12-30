import { useEffect, useState, useSyncExternalStore } from 'react'
import type { Lengths, LotShape } from '@/components/site-plan/geometry'
import { SiteInput } from './input'
import { SiteSim } from './SiteSim'

/** Crea el terreno una vez por visita y lo mantiene avanzando mientras `running`. */
export function useSiteSim(shape: LotShape, measured: Lengths, running: boolean) {
  const [{ sim, input }] = useState(() => {
    const created = new SiteSim(shape, measured)
    return { sim: created, input: new SiteInput(created) }
  })
  const hint = useSyncExternalStore(sim.subscribe, sim.getHint)

  useEffect(() => {
    if (!running) return
    let previous = performance.now()
    let request = requestAnimationFrame(function tick(now) {
      sim.advance(Math.min(0.1, Math.max(0, now - previous) / 1000))
      previous = now
      request = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(request)
  }, [sim, running])

  return { sim, input, hint }
}

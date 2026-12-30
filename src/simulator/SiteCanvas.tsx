import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { useMediaQuery } from '@/lib/useMediaQuery'
import type { SiteInput } from './input'
import type { SiteSim } from './SiteSim'
import type { SiteView, Vantage } from './view/SiteView'

export type { Vantage }

interface SiteCanvasProps {
  sim: SiteSim
  input: SiteInput
  /** Nombre y categoría que aparecen en el letrero de la obra. */
  name: string
  category: string
  vantage: Vantage
  dark: boolean
  /** Lindero en curso, según el orden de `sidesOf`; −1 si no hay. */
  edge: number
  /** Lo que se lee en la pantalla del equipo. */
  reading: { value: string; label: string }
  /** Rótulos sobre el punto de medición y sobre el jalón. */
  labels: { station?: ReactNode; target?: ReactNode }
  /** Se muestra mientras carga y si el navegador no puede dibujar en 3D. */
  fallback: (state: 'loading' | 'failed') => ReactNode
  className?: string
}

export function SiteCanvas(props: SiteCanvasProps) {
  const { sim, input, name, category, vantage, dark, edge, reading, labels, fallback, className } = props
  const canvas = useRef<HTMLCanvasElement>(null)
  const station = useRef<HTMLDivElement>(null)
  const target = useRef<HTMLDivElement>(null)
  const [view, setView] = useState<SiteView | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)')
  const light = dark ? 'dusk' : 'day'
  const [initial] = useState({ name, category, light, vantage, calm } as const)

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    let active: SiteView | null = null
    let cancelled = false
    // three.js pesa: solo se descarga al entrar a medir
    import('./view/SiteView')
      .then(async ({ SiteView }) => {
        if (cancelled) return
        active = new SiteView(element, sim, initial)
        await active.load()
        if (cancelled) return
        setView(active)
        setState('ready')
      })
      .catch((error: unknown) => {
        console.warn('No se pudo mostrar el terreno en 3D:', error)
        if (!cancelled) setState('failed')
      })
    return () => {
      cancelled = true
      active?.dispose()
      setView(null)
    }
  }, [sim, initial])

  useEffect(() => {
    if (!view) return
    const box = canvas.current!.parentElement!
    const observer = new ResizeObserver(() => view.resize(box.clientWidth, box.clientHeight))
    observer.observe(box)
    const stop = sim.onFrame((dt) => {
      view.render(dt)
      const place = (label: HTMLDivElement | null, spot: { x: number; z: number }, y: number) => {
        if (!label) return
        const at = view.anchor(spot.x, y, spot.z)
        label.style.visibility = at ? 'visible' : 'hidden'
        if (at) label.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px)`
      }
      place(station.current, sim.stand.at, sim.targetY - 0.75)
      place(target.current, sim.stand.target, sim.targetY + 0.95)
    })
    return () => {
      stop()
      observer.disconnect()
    }
  }, [view, sim])

  useEffect(() => void view?.setLight(light), [view, light])
  useEffect(() => view?.setVantage(vantage), [view, vantage])
  useEffect(() => view?.setEdge(edge), [view, edge])
  useEffect(() => view?.setReading(reading.value, reading.label), [view, reading.value, reading.label])
  useGestures(canvas, view, input)

  return (
    <div className={cn('relative overflow-hidden bg-sunken', className)}>
      <canvas
        ref={canvas}
        role="img"
        aria-label={
          vantage === 'lens'
            ? 'Vista simulada de la cámara del equipo, apuntando al jalón'
            : 'Terreno simulado en 3D, con el equipo Geova y una persona sosteniendo el jalón'
        }
        className={cn(
          'block size-full cursor-grab touch-none transition-opacity duration-500 select-none active:cursor-grabbing',
          state !== 'ready' && 'opacity-0',
        )}
      />
      {state !== 'ready' && <div className="absolute inset-0 grid place-items-center">{fallback(state)}</div>}
      {labels.station && (
        <div ref={station} aria-hidden className="pointer-events-none invisible absolute top-0 left-0">
          {labels.station}
        </div>
      )}
      {labels.target && (
        <div ref={target} aria-hidden className="pointer-events-none invisible absolute top-0 left-0">
          {labels.target}
        </div>
      )}
    </div>
  )
}

/** Arrastrar para mirar, rueda o pellizco para acercar, y las flechas para mover el equipo. */
function useGestures(canvas: React.RefObject<HTMLCanvasElement | null>, view: SiteView | null, input: SiteInput) {
  useEffect(() => {
    const element = canvas.current
    if (!element || !view) return
    const pointers = new Map<number, { x: number; y: number }>()
    const spread = () => {
      const [a, b] = [...pointers.values()]
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
    }
    const down = (event: PointerEvent) => {
      if (event.button > 0) return
      element.setPointerCapture(event.pointerId)
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    }
    const move = (event: PointerEvent) => {
      const last = pointers.get(event.pointerId)
      if (!last) return
      const before = spread()
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
      if (pointers.size === 1) view.drag(event.clientX - last.x, event.clientY - last.y)
      else if (before) view.zoomBy(spread() / before)
    }
    const up = (event: PointerEvent) => void pointers.delete(event.pointerId)
    const wheel = (event: WheelEvent) => {
      event.preventDefault()
      view.zoomBy(Math.exp(-event.deltaY * (event.deltaMode ? 0.05 : 0.0014)))
    }
    element.addEventListener('pointerdown', down)
    element.addEventListener('pointermove', move)
    element.addEventListener('pointerup', up)
    element.addEventListener('pointercancel', up)
    element.addEventListener('wheel', wheel, { passive: false })
    const stop = input.listen((factor) => view.zoomBy(factor))
    return () => {
      stop()
      element.removeEventListener('pointerdown', down)
      element.removeEventListener('pointermove', move)
      element.removeEventListener('pointerup', up)
      element.removeEventListener('pointercancel', up)
      element.removeEventListener('wheel', wheel)
    }
  }, [canvas, view, input])
}

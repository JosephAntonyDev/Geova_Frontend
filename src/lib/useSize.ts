import { useCallback, useState } from 'react'

/** Mide un elemento en píxeles reales, para que el texto de los SVG no se encoja en celular. */
export function useSize<T extends Element>() {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null)
  const ref = useCallback((element: T | null) => {
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry!.contentRect
      setSize({ width: Math.round(width), height: Math.round(height) })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return [ref, size] as const
}

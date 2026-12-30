import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { ChartTooltip } from '@/components/charts/LineChart'
import { cn } from '@/lib/cn'
import { format } from '@/lib/format'
import { useSize } from '@/lib/useSize'
import { POINTS_PER_ROW, toHeights } from './relief'
import { projectSurface } from './surface'

/** Ámbar hacia arriba, azul hacia abajo, gris al nivel promedio. */
function fillFor(height: number, peak: number) {
  const amount = Math.round(Math.min(1, Math.abs(height) / peak) * 100)
  return `color-mix(in oklab, var(${height >= 0 ? '--data-1' : '--data-2'}) ${amount}%, var(--data-mid))`
}

export function ReliefSurface({ points, className }: { points: number[]; className?: string }) {
  const [ref, size] = useSize<HTMLDivElement>()
  const [azimuth, setAzimuth] = useState(38)
  const [hover, setHover] = useState<number | null>(null)
  const drag = useRef<{ x: number; azimuth: number } | null>(null)

  const { heights } = toHeights(points)
  const peak = heights.reduce((max, height) => Math.max(max, Math.abs(height)), 0.1)
  const facets = size ? projectSurface(heights, azimuth, size.width, size.height) : []
  const focused = facets.find((facet) => facet.index === hover)

  function start(event: PointerEvent<SVGSVGElement>) {
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { x: event.clientX, azimuth }
    setHover(null)
  }

  function move(event: PointerEvent) {
    if (drag.current) setAzimuth(drag.current.azimuth - (event.clientX - drag.current.x) * 0.5)
  }

  function rotate(event: KeyboardEvent) {
    const delta = event.key === 'ArrowLeft' ? 10 : event.key === 'ArrowRight' ? -10 : 0
    if (!delta) return
    event.preventDefault()
    setAzimuth((value) => value + delta)
  }

  return (
    <figure className={className}>
      <div ref={ref} className="relative h-72 sm:h-96">
        {size && (
          <svg
            width={size.width}
            height={size.height}
            role="img"
            aria-label={`Superficie del suelo. Del punto más hondo al más alto hay ${format.centimeters(Math.max(...heights) - Math.min(...heights))}. Gira con las flechas.`}
            tabIndex={0}
            onPointerDown={start}
            onPointerMove={move}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
            onPointerLeave={() => setHover(null)}
            onKeyDown={rotate}
            className="absolute inset-0 cursor-grab touch-pan-y rounded-control active:cursor-grabbing"
          >
            {facets.map((facet) => (
              <polygon
                key={facet.index}
                points={facet.points.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}
                fill={fillFor(facet.height, peak)}
                stroke={facet.index === hover ? 'var(--ink)' : 'var(--surface)'}
                strokeWidth={facet.index === hover ? 2 : 1}
                strokeLinejoin="round"
                onPointerEnter={() => !drag.current && setHover(facet.index)}
              />
            ))}
          </svg>
        )}
        {focused && size && (
          <ChartTooltip x={focused.center.x} y={focused.center.y} width={size.width}>
            <strong className="tabular-nums">{format.signedCentimeters(focused.height)}</strong>
            <span className="text-on-navy-2">
              Fila {Math.floor(focused.index / POINTS_PER_ROW) + 1}, punto {(focused.index % POINTS_PER_ROW) + 1}
            </span>
          </ChartTooltip>
        )}
      </div>
      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-sm text-ink-3">
        <div className="flex items-center gap-2.5">
          Hondo
          <span className="relative flex h-2 w-40 overflow-hidden rounded-full">
            {[-1, -0.66, -0.33, 0, 0.33, 0.66, 1].map((stop) => (
              <span key={stop} className={cn('flex-1')} style={{ background: fillFor(stop, 1) }} />
            ))}
          </span>
          Alto
        </div>
        <span>Arrastra para girar. La altura está exagerada para que se note.</span>
      </figcaption>
    </figure>
  )
}

import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { cn } from '@/lib/cn'
import { useSize } from '@/lib/useSize'
import { niceTicks } from './scale'

export interface ChartPoint {
  label: string
  value: number
}

interface LineChartProps {
  /** Describe la serie para lectores de pantalla. */
  label: string
  data: ChartPoint[]
  format: (value: number) => string
  /** Marcas del eje; por defecto igual que `format`. */
  formatTick?: (value: number) => string
  /** Rango mínimo a mostrar: evita que el ruido de un sensor parezca una montaña. */
  domain?: [min: number, max: number]
  /** Umbrales con nombre, p. ej. el límite de inclinación. */
  references?: { value: number; label: string }[]
  /** Etiquetas del eje X; [inicio, fin] */
  xLabels?: [string, string]
  /** Área entre la línea y este valor. */
  baseline?: number
  className?: string
}

const MARGIN = { top: 12, right: 12, bottom: 24 }

/**
 * Una serie, un eje. Hecha en SVG y sin librerías porque redibuja cinco veces por
 * segundo en la pantalla del propio equipo (una Raspberry Pi).
 */
export function LineChart({
  label,
  data,
  format,
  formatTick = format,
  domain,
  references = [],
  xLabels,
  baseline,
  className,
}: LineChartProps) {
  const [ref, size] = useSize<HTMLDivElement>()
  const [hover, setHover] = useState<number | null>(null)

  const width = size?.width ?? 0
  const height = size?.height ?? 0
  const innerHeight = Math.max(0, height - MARGIN.top - MARGIN.bottom)

  const values = data.map((point) => point.value)
  const ticks = niceTicks(
    values.reduce((min, value) => Math.min(min, value), domain?.[0] ?? Infinity),
    values.reduce((max, value) => Math.max(max, value), domain?.[1] ?? -Infinity),
    height < 160 ? 2 : 4,
  )
  const low = ticks[0]!
  const high = ticks.at(-1)!

  // El margen crece con la etiqueta más larga para que «10.00 m» no se corte.
  const left = 14 + Math.max(...ticks.map((tick) => formatTick(tick).length)) * 6.5
  const innerWidth = Math.max(0, width - left - MARGIN.right)

  const x = (index: number) => left + (data.length > 1 ? index / (data.length - 1) : 0.5) * innerWidth
  const y = (value: number) => MARGIN.top + (1 - (value - low) / (high - low)) * innerHeight

  const line = data.map((point, index) => `${index ? 'L' : 'M'}${x(index).toFixed(1)} ${y(point.value).toFixed(1)}`).join('')
  const lastIndex = data.length - 1
  const focused = hover === null ? null : Math.min(hover, lastIndex)
  const point = focused === null ? undefined : data[focused]

  function track(event: PointerEvent<SVGSVGElement>) {
    const position = event.clientX - event.currentTarget.getBoundingClientRect().left - left
    setHover(Math.max(0, Math.min(lastIndex, Math.round((position / innerWidth) * lastIndex))))
  }

  function step(event: KeyboardEvent) {
    const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!delta) return
    event.preventDefault()
    setHover((current) => Math.max(0, Math.min(lastIndex, (current ?? lastIndex) + delta)))
  }

  return (
    <div ref={ref} className={cn('relative h-56', className)}>
      {width > 0 && data.length > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`${label}. Último valor: ${format(values[lastIndex]!)}`}
          tabIndex={0}
          onPointerMove={track}
          onPointerDown={track}
          onPointerLeave={() => setHover(null)}
          onKeyDown={step}
          onBlur={() => setHover(null)}
          className="absolute inset-0 touch-pan-y rounded-control text-xs"
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={left} x2={width - MARGIN.right} y1={y(tick)} y2={y(tick)} stroke="var(--line)" />
              <text x={left - 8} y={y(tick)} textAnchor="end" dominantBaseline="central" className="fill-ink-3 tabular-nums">
                {formatTick(tick)}
              </text>
            </g>
          ))}
          {references.map((reference) => (
            <g key={reference.label}>
              <line
                x1={left}
                x2={width - MARGIN.right}
                y1={y(reference.value)}
                y2={y(reference.value)}
                stroke="var(--ink-2)"
                strokeWidth={1.5}
                strokeDasharray="6 4"
              />
              <text
                x={width - MARGIN.right}
                y={y(reference.value) - 6}
                textAnchor="end"
                paintOrder="stroke"
                stroke="var(--surface)"
                strokeWidth={4}
                className="fill-ink-2 font-medium"
              >
                {reference.label}
              </text>
            </g>
          ))}
          {baseline !== undefined && data.length > 1 && (
            <path d={`${line}L${x(lastIndex)} ${y(baseline)}L${x(0)} ${y(baseline)}Z`} fill="var(--data-1)" fillOpacity={0.12} />
          )}
          <path d={line} fill="none" stroke="var(--data-1)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          <circle cx={x(lastIndex)} cy={y(values[lastIndex]!)} r={4} fill="var(--data-1)" stroke="var(--surface)" strokeWidth={2} />
          {xLabels && (
            <g className="fill-ink-3">
              <text x={left} y={height - 6}>
                {xLabels[0]}
              </text>
              <text x={width - MARGIN.right} y={height - 6} textAnchor="end">
                {xLabels[1]}
              </text>
            </g>
          )}
          {point && focused !== null && (
            <g>
              <line x1={x(focused)} x2={x(focused)} y1={MARGIN.top} y2={height - MARGIN.bottom} stroke="var(--line-strong)" />
              <circle cx={x(focused)} cy={y(point.value)} r={5} fill="var(--data-1)" stroke="var(--surface)" strokeWidth={2} />
            </g>
          )}
        </svg>
      )}
      {point && focused !== null && (
        <ChartTooltip x={x(focused)} y={y(point.value)} width={width}>
          <strong className="tabular-nums">{format(point.value)}</strong>
          <span className="text-on-navy-2">{point.label}</span>
        </ChartTooltip>
      )}
    </div>
  )
}

interface ChartTooltipProps {
  x: number
  y: number
  /** Ancho del contenedor, para no salirse por los lados. */
  width: number
  children: React.ReactNode
}

export function ChartTooltip({ x, y, width, children }: ChartTooltipProps) {
  const shift = x < 80 ? '0%' : x > width - 80 ? '-100%' : '-50%'
  return (
    <div
      role="status"
      style={{ left: x, top: y, transform: `translate(${shift}, calc(-100% - 0.75rem))` }}
      className="pointer-events-none absolute z-10 flex flex-col rounded-md bg-navy px-2.5 py-1.5 text-xs whitespace-nowrap text-on-navy shadow-float"
    >
      {children}
    </div>
  )
}

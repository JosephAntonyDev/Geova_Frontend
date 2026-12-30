import { cn } from '@/lib/cn'
import { format } from '@/lib/format'
import { useSize } from '@/lib/useSize'
import { sideLabel, type LotShape, type Plan, type PlanEdge, type Point, type Side } from './geometry'

/** Escala y centra el polígono dentro de un recuadro. */
function fit(plan: Plan, width: number, height: number, padding: number) {
  const xs = plan.edges.map((edge) => edge.from.x)
  const ys = plan.edges.map((edge) => edge.from.y)
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const scale = Math.max(
    0.01,
    Math.min((width - padding * 2) / (maxX - minX || 1), (height - padding * 2) / (maxY - minY || 1)),
  )
  const offsetX = (width - (maxX - minX) * scale) / 2 - minX * scale
  const offsetY = (height - (maxY - minY) * scale) / 2 - minY * scale
  return { scale, place: ({ x, y }: Point) => ({ x: x * scale + offsetX, y: y * scale + offsetY }) }
}

const pointList = (points: Point[]) => points.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')

function describe(plan: Plan, shape: LotShape) {
  const parts = plan.edges.map(
    (edge) => `${sideLabel(edge.side, shape)}: ${edge.length ? format.meters(edge.length) : 'sin medir'}`,
  )
  const area = plan.area ? `. Área: ${format.area(plan.area)}` : ''
  return `Croquis del terreno. ${parts.join(', ')}${area}`
}

/** Croquis pequeño, sin cotas: es la imagen de cada proyecto en listas. */
export function SitePlanThumb({ plan, shape, className }: { plan: Plan; shape: LotShape; className?: string }) {
  const { place } = fit(plan, 320, 200, 34)
  return (
    <svg viewBox="0 0 320 200" role="img" aria-label={describe(plan, shape)} className={cn('bg-plan bg-sunken/60', className)}>
      {plan.complete && (
        <polygon points={pointList(plan.edges.map((edge) => place(edge.from)))} fill="var(--brand)" fillOpacity={0.22} />
      )}
      {/* Primero los pendientes, para que los medidos queden encima en las esquinas */}
      {[...plan.edges]
        .sort((a, b) => Number(!!a.length) - Number(!!b.length))
        .map((edge) => {
          const from = place(edge.from)
          const to = place(edge.to)
          return (
            <line
              key={edge.side}
              {...{ x1: from.x, y1: from.y, x2: to.x, y2: to.y }}
              stroke={edge.length ? 'var(--data-1)' : 'var(--line-strong)'}
              strokeWidth={edge.length ? 4 : 2}
              strokeDasharray={edge.length ? undefined : '6 7'}
              strokeLinecap="round"
            />
          )
        })}
      {plan.edges.map((edge) => {
        const { x, y } = place(edge.from)
        return <circle key={edge.side} cx={x} cy={y} r={3.5} fill="var(--surface)" stroke="var(--ink-2)" strokeWidth={2} />
      })}
    </svg>
  )
}

interface SitePlanProps {
  plan: Plan
  shape: LotShape
  /** Lado resaltado, p. ej. el que se está midiendo. */
  active?: Side
  onSelect?: (side: Side) => void
  /** Marca dónde va el equipo en el lado activo y hacia dónde apunta. */
  aim?: { dual: boolean; secondHalf: boolean }
  /** Oculta escala y norte cuando hay poco espacio. */
  compact?: boolean
  className?: string
}

const GAP = 26

/** Por debajo de esto las cotas se enciman: se dibuja la versión sin texto. */
const MIN_SIZE = { width: 200, height: 140 }

/** Croquis acotado a escala, con las convenciones de un plano: cotas, escala gráfica y norte. */
export function SitePlan({ plan, shape, active, onSelect, aim, compact, className }: SitePlanProps) {
  const [ref, size] = useSize<HTMLDivElement>()
  return (
    <div ref={ref} className={cn('relative min-h-0 overflow-hidden bg-plan', className)}>
      {size &&
        (size.width >= MIN_SIZE.width && size.height >= MIN_SIZE.height ? (
          <Drawing {...{ plan, shape, active, onSelect, aim, compact }} width={size.width} height={size.height} />
        ) : (
          <SitePlanThumb plan={plan} shape={shape} className="absolute inset-0 size-full bg-transparent bg-none" />
        ))}
    </div>
  )
}

function Drawing({
  plan,
  shape,
  active,
  onSelect,
  aim,
  compact,
  width,
  height,
}: Omit<SitePlanProps, 'className'> & { width: number; height: number }) {
  const { scale, place } = fit(plan, width, height, compact ? 46 : 62)
  const center = place({
    x: plan.edges.reduce((sum, edge) => sum + edge.from.x, 0) / plan.edges.length,
    y: plan.edges.reduce((sum, edge) => sum + edge.from.y, 0) / plan.edges.length,
  })

  const target = aim && plan.edges.find((edge) => edge.side === active)

  return (
    <svg width={width} height={height} role="img" aria-label={describe(plan, shape)} className="absolute inset-0 text-[13px]">
      <polygon
        points={pointList(plan.edges.map((edge) => place(edge.from)))}
        fill={plan.complete ? 'var(--brand)' : 'var(--surface)'}
        fillOpacity={plan.complete ? 0.2 : 0.6}
      />
      {plan.edges.map((edge) => (
        <Edge
          key={edge.side}
          edge={edge}
          from={place(edge.from)}
          to={place(edge.to)}
          label={sideLabel(edge.side, shape)}
          active={edge.side === active}
          onSelect={onSelect && (() => onSelect(edge.side))}
        />
      ))}
      {plan.edges.map((edge) => {
        const { x, y } = place(edge.from)
        return <circle key={edge.side} cx={x} cy={y} r={4} fill="var(--surface)" stroke="var(--ink)" strokeWidth={2} />
      })}
      {target && <AimMark from={place(target.from)} to={place(target.to)} {...aim} />}
      <text x={center.x} y={center.y} textAnchor="middle" className="fill-ink">
        <tspan className="type-reading" fontSize={compact ? 22 : 32} dominantBaseline="middle">
          {plan.area ? format.area(plan.area) : `${plan.measured} de ${plan.total}`}
        </tspan>
        {!plan.area && (
          <tspan x={center.x} dy={compact ? 21 : 28} className="fill-ink-3">
            {plan.broken ? 'Los lados no cierran' : 'lados medidos'}
          </tspan>
        )}
      </text>
      {!compact && (
        <>
          {plan.complete && <ScaleBar scale={scale} height={height} />}
          {shape === 'quad' && <North x={width - 28} />}
        </>
      )}
    </svg>
  )
}

interface EdgeProps {
  edge: PlanEdge
  from: Point
  to: Point
  label: string
  active: boolean
  onSelect?: () => void
}

function Edge({ edge, from, to, label, active, onSelect }: EdgeProps) {
  const length = Math.hypot(to.x - from.x, to.y - from.y) || 1
  const unit = { x: (to.x - from.x) / length, y: (to.y - from.y) / length }
  // El polígono avanza en sentido horario: esta normal apunta hacia afuera.
  const normal = { x: unit.y, y: -unit.x }
  const move = (point: Point, distance: number) => ({
    x: point.x + normal.x * distance,
    y: point.y + normal.y * distance,
  })
  const [a, b] = [move(from, GAP), move(to, GAP)]
  const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }

  // El texto sigue a la cota, pero nunca queda de cabeza.
  let angle = (Math.atan2(unit.y, unit.x) * 180) / Math.PI
  if (angle > 90 || angle <= -90) angle += 180

  const line = { x1: from.x, y1: from.y, x2: to.x, y2: to.y }
  const tick = (point: Point) => {
    const slash = { x: (unit.x + normal.x) * 4, y: (unit.y + normal.y) * 4 }
    return (
      <line
        x1={point.x - slash.x}
        y1={point.y - slash.y}
        x2={point.x + slash.x}
        y2={point.y + slash.y}
        stroke="var(--ink-2)"
        strokeWidth={1.5}
      />
    )
  }

  return (
    <g onClick={onSelect} className={cn(onSelect && 'cursor-pointer')}>
      {active && <line {...line} stroke="var(--brand)" strokeOpacity={0.35} strokeWidth={14} strokeLinecap="round" />}
      <line
        {...line}
        stroke={edge.length ? 'var(--data-1)' : active ? 'var(--brand)' : 'var(--line-strong)'}
        strokeWidth={edge.length ? 4 : 2.5}
        strokeDasharray={edge.length ? undefined : '7 8'}
        strokeLinecap="round"
      />
      {edge.length !== null && (
        <g stroke="var(--line-strong)" strokeWidth={1}>
          {[from, to].map((point, index) => {
            const start = move(point, 8)
            const end = move(point, GAP + 5)
            return <line key={index} x1={start.x} y1={start.y} x2={end.x} y2={end.y} />
          })}
          <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} />
          {tick(a)}
          {tick(b)}
        </g>
      )}
      <text
        transform={`translate(${middle.x} ${middle.y}) rotate(${angle})`}
        textAnchor="middle"
        dominantBaseline="central"
        paintOrder="stroke"
        stroke="var(--surface)"
        strokeWidth={8}
        strokeLinejoin="round"
        className={cn('tabular-nums', edge.length || active ? 'fill-ink font-semibold' : 'fill-ink-3')}
      >
        {edge.length ? format.meters(edge.length) : label}
      </text>
      {onSelect && <line {...line} stroke="transparent" strokeWidth={44} />}
    </g>
  )
}

/** El octágono es el equipo; la flecha, hacia dónde mide. */
function AimMark({ from, to, dual, secondHalf }: { from: Point; to: Point; dual: boolean; secondHalf: boolean }) {
  const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }
  const at = dual ? middle : from
  const end = secondHalf ? from : to
  const length = Math.hypot(end.x - at.x, end.y - at.y) || 1
  const unit = { x: (end.x - at.x) / length, y: (end.y - at.y) / length }
  const along = (distance: number, side = 0) =>
    `${(at.x + unit.x * distance - unit.y * side).toFixed(1)},${(at.y + unit.y * distance + unit.x * side).toFixed(1)}`
  const tip = Math.max(26, length - 9)
  return (
    <g pointerEvents="none">
      <polygon points={`${along(tip)} ${along(tip - 13, 7)} ${along(tip - 13, -7)}`} fill="var(--ink)" />
      <circle cx={at.x} cy={at.y} r={12} fill="var(--ink)" />
      <polygon
        points="-2.5,-6 2.5,-6 6,-2.5 6,2.5 2.5,6 -2.5,6 -6,2.5 -6,-2.5"
        transform={`translate(${at.x} ${at.y})`}
        fill="var(--brand)"
      />
    </g>
  )
}

function ScaleBar({ scale, height }: { scale: number; height: number }) {
  const meters = [5, 2, 1, 0.5].find((step) => step * scale <= 110) ?? 0.5
  const length = meters * scale
  return (
    <g transform={`translate(16 ${height - 16})`} className="fill-ink-2">
      <rect width={length / 2} height={4} y={-4} fill="var(--ink-2)" />
      <rect x={length / 2} width={length / 2} height={4} y={-4} fill="var(--surface)" stroke="var(--ink-2)" />
      <text x={length + 8} fontSize={12}>
        {meters} m
      </text>
    </g>
  )
}

function North({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 36)`} aria-hidden>
      <path d="M0 -18 L7 8 L0 3 Z" fill="var(--ink-2)" />
      <path d="M0 -18 L-7 8 L0 3 Z" fill="var(--surface)" stroke="var(--ink-2)" strokeLinejoin="round" />
      <text y={22} textAnchor="middle" fontSize={12} className="fill-ink-2 font-semibold">
        N
      </text>
    </g>
  )
}

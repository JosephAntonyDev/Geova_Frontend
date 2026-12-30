import { cn } from '@/lib/cn'
import { format } from '@/lib/format'
import { isLevel, MAX_INCLINATION } from './rules'

/** Recorrido visible del nivel, un poco mayor que el rango útil. */
const LEVEL_RANGE = 24

/** Nivel de burbuja: la misma lectura que cualquier topógrafo ya sabe interpretar. */
export function BubbleLevel({ degrees, className }: { degrees: number; className?: string }) {
  const level = isLevel(degrees)
  const position = 50 + (Math.max(-LEVEL_RANGE, Math.min(LEVEL_RANGE, degrees)) / LEVEL_RANGE) * 42
  const safe = (MAX_INCLINATION / LEVEL_RANGE) * 42
  return (
    <div className={cn('flex items-center gap-2 rounded-full bg-surface/95 py-1.5 pr-4 pl-1.5 shadow-float', className)}>
      <div
        role="meter"
        aria-label="Inclinación"
        aria-valuemin={-LEVEL_RANGE}
        aria-valuemax={LEVEL_RANGE}
        aria-valuenow={Math.round(degrees)}
        aria-valuetext={`${format.degrees(degrees)}, ${level ? 'nivelado' : 'fuera de rango'}`}
        className={cn(
          'relative h-7 min-w-0 flex-1 overflow-hidden rounded-full transition-colors',
          level ? 'bg-vial' : 'bg-vial-off',
        )}
      >
        <span className="absolute inset-y-0 border-x-2 border-navy/60" style={{ left: `${50 - safe}%`, right: `${50 - safe}%` }} />
        <span className="absolute inset-y-1 left-1/2 w-px bg-navy/50" />
        <span
          className="absolute top-1/2 h-5 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/80 shadow-[inset_0_-3px_5px_rgb(3_19_40/0.25)] transition-[left] duration-200 ease-linear"
          style={{ left: `${position}%` }}
        />
      </div>
      <span className="w-12 text-right font-semibold tabular-nums">{format.degrees(degrees)}</span>
    </div>
  )
}

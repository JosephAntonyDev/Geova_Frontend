import { Check } from 'lucide-react'
import { sideLabel, sidesOf } from '@/components/site-plan/geometry'
import type { Project, Side } from '@/features/projects/types'
import { cn } from '@/lib/cn'
import { format } from '@/lib/format'

interface SideSelectorProps {
  project: Project
  active: Side | null
  onSelect: (side: Side) => void
  disabled?: boolean
}

export function SideSelector({ project, active, onSelect, disabled }: SideSelectorProps) {
  const sides = sidesOf(project.shape)
  return (
    <div role="group" aria-label="Lindero a medir" className={cn('grid gap-1.5', sides.length === 4 ? 'grid-cols-4' : 'grid-cols-3')}>
      {sides.map((side) => {
        const reading = project.readings.find((candidate) => candidate.side === side)
        return (
          <button
            key={side}
            type="button"
            disabled={disabled}
            aria-pressed={side === active}
            onClick={() => onSelect(side)}
            className={cn(
              'flex h-13 flex-col items-center justify-center rounded-control border text-sm transition-colors disabled:opacity-60',
              side === active
                ? 'border-brand bg-brand-soft font-semibold'
                : 'border-line bg-surface text-ink-2 hover:border-line-strong',
            )}
          >
            {sideLabel(side, project.shape)}
            {reading ? (
              <span className="flex items-center gap-1 text-xs font-semibold text-ok tabular-nums">
                <Check aria-hidden className="size-3" strokeWidth={3.5} />
                {format.decimal(reading.distanceM)}
                <span className="sr-only">metros, medido</span>
              </span>
            ) : (
              <span className="text-xs text-ink-3">sin medir</span>
            )}
          </button>
        )
      })}
    </div>
  )
}

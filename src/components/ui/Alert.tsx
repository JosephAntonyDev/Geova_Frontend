import { Check, Info, TriangleAlert, X, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type AlertTone = 'info' | 'ok' | 'warn' | 'danger'

const tones: Record<AlertTone, { icon: LucideIcon; box: string; mark: string }> = {
  info: { icon: Info, box: 'bg-info-soft', mark: 'bg-info text-surface' },
  ok: { icon: Check, box: 'bg-ok-soft', mark: 'bg-ok text-surface' },
  warn: { icon: TriangleAlert, box: 'bg-brand-soft', mark: 'bg-brand text-on-brand' },
  danger: { icon: X, box: 'bg-danger-soft', mark: 'bg-danger text-surface' },
}

/** El octágono del cabezal del equipo, que ya era el icono de alerta de Geova. */
export function StatusIcon({ tone, size = 'md' }: { tone: AlertTone; size?: 'sm' | 'md' | 'lg' }) {
  const { icon: Icon, mark } = tones[tone]
  return (
    <span
      aria-hidden
      className={cn(
        'shape-octagon grid shrink-0 place-items-center',
        { sm: 'size-6', md: 'size-10', lg: 'size-14' }[size],
        mark,
      )}
    >
      <Icon className="size-1/2" strokeWidth={2.5} />
    </span>
  )
}

interface AlertProps {
  tone: AlertTone
  title?: string
  children?: ReactNode
  action?: ReactNode
  className?: string
}

/** Aviso dentro de la página, para algo que sigue siendo cierto. Para lo pasajero, usa `notify`. */
export function Alert({ tone, title, children, action, className }: AlertProps) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn('flex flex-wrap items-center gap-x-3 gap-y-2 rounded-control p-3 text-sm', tones[tone].box, className)}
    >
      <StatusIcon tone={tone} size="sm" />
      <div className="min-w-48 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn(title && 'text-ink-2')}>{children}</div>}
      </div>
      {action}
    </div>
  )
}

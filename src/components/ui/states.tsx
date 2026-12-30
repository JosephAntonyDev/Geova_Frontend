import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { errorMessage } from '@/lib/notify'
import { StatusIcon } from './Alert'
import { Button } from './Button'

interface StateProps {
  visual?: ReactNode
  title: string
  children?: ReactNode
  action?: ReactNode
  /** Cuando ocupa la pantalla completa, su título es el de la página. */
  page?: boolean
  className?: string
}

/** Pantalla o sección sin contenido: dice qué falta y cómo llenarlo. */
export function EmptyState({ visual, title, children, action, page, className }: StateProps) {
  const Title = page ? 'h1' : 'h2'
  return (
    <div className={cn('flex flex-col items-center gap-4 px-6 py-14 text-center', className)}>
      {visual}
      <div className="max-w-md">
        <Title className="type-title text-xl">{title}</Title>
        {children && <p className="mt-1.5 text-ink-2">{children}</p>}
      </div>
      {action && <div className="flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  )
}

/** Error al cargar datos, siempre con una salida. */
export function ErrorState({ title, error, onRetry }: { title: string; error: unknown; onRetry?: () => void }) {
  return (
    <EmptyState
      visual={<StatusIcon tone="danger" size="lg" />}
      title={title}
      action={
        onRetry && (
          <Button variant="primary" onClick={onRetry}>
            Reintentar
          </Button>
        )
      }
    >
      {errorMessage(error)}
    </EmptyState>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn('animate-pulse rounded-control bg-sunken', className)} />
}

import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/cn'

export function Card({ className, ...props }: ComponentProps<'section'>) {
  return <section {...props} className={cn('rounded-card border border-line bg-surface', className)} />
}

export function CardHeader({ title, note, action }: { title: string; note?: ReactNode; action?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 pt-4 pb-3 sm:px-5 sm:pt-5">
      <div className="min-w-0">
        <h2 className="type-title text-lg">{title}</h2>
        {note && <p className="text-sm text-ink-3">{note}</p>}
      </div>
      {action}
    </header>
  )
}

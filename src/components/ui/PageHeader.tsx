import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useDocumentTitle } from '@/lib/useDocumentTitle'

interface PageHeaderProps {
  title: string
  /** Texto bajo el título: datos o contexto corto. */
  children?: ReactNode
  back?: { to: string; label: string }
  actions?: ReactNode
}

/** Encabezado único de todas las pantallas. También pone el título de la pestaña. */
export function PageHeader({ title, children, back, actions }: PageHeaderProps) {
  useDocumentTitle(title)
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        {back && (
          <Link
            to={back.to}
            className="-ml-1.5 mb-1 inline-flex min-h-9 items-center gap-1 rounded-control pr-2 text-sm font-semibold text-ink-3 hover:text-ink"
          >
            <ChevronLeft aria-hidden className="size-5" />
            {back.label}
          </Link>
        )}
        <h1 className="type-display text-[1.75rem] sm:text-4xl">{title}</h1>
        {children && (
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-ink-2">{children}</div>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 max-sm:w-full">{actions}</div>}
    </header>
  )
}

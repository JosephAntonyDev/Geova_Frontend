import { cn } from '@/lib/cn'

export interface Column {
  label: string
  value: number
  /** Texto sobre la columna. Vacío para no mostrar nada. */
  display: string
  /** Nombre completo para lectores de pantalla. */
  description?: string
  emphasis?: boolean
}

/** Pocas columnas, cada una con su valor escrito: no necesita ejes ni leyenda. */
export function ColumnChart({ label, columns, className }: { label: string; columns: Column[]; className?: string }) {
  const max = Math.max(...columns.map((column) => Math.abs(column.value)), 1e-6)
  return (
    <ul aria-label={label} className={cn('flex h-40 items-stretch gap-2', className)}>
      {columns.map((column) => (
        <li key={column.label} className="flex min-w-0 flex-1 flex-col items-center text-center text-xs">
          <div className="flex w-full flex-1 flex-col items-center justify-end border-b border-line-strong/50">
            <span className="mb-1 font-semibold tabular-nums">{column.display}</span>
            <span
              aria-hidden
              className={cn('w-full max-w-6 rounded-t', column.emphasis === false ? 'bg-data-mid' : 'bg-data-1')}
              style={{ height: `${(Math.abs(column.value) / max) * 74}%` }}
            />
          </div>
          <span className="mt-1.5 w-full truncate text-ink-3">
            <span aria-hidden={column.description ? true : undefined}>{column.label}</span>
            {column.description && <span className="sr-only">{column.description}</span>}
          </span>
        </li>
      ))}
    </ul>
  )
}

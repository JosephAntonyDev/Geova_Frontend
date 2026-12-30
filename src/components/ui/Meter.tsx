import type { ReactNode } from 'react'

/** Barra 0–100 con su valor escrito: el color nunca es la única señal. */
export function Meter({ label, value, display }: { label: string; value: number; display: ReactNode }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="text-ink-2">{label}</span>
        <span className="font-semibold tabular-nums">{display}</span>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuenow={Math.round(value)}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-data-1/20"
      >
        <div className="h-full rounded-full bg-data-1" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </div>
    </div>
  )
}

import type { LucideIcon } from 'lucide-react'
import { useId } from 'react'
import { cn } from '@/lib/cn'

interface Option<T extends string> {
  value: T
  label: string
  icon?: LucideIcon
}

interface SegmentedProps<T extends string> {
  /** Nombre accesible del grupo. */
  label: string
  options: readonly Option<T>[]
  value: T
  onChange: (value: T) => void
  /** Muestra solo iconos; el texto queda para lectores de pantalla. */
  iconOnly?: boolean
  disabled?: boolean
  className?: string
}

/** Selector de una opción entre pocas. Son radios nativos: funcionan con las flechas del teclado. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  iconOnly,
  disabled,
  className,
}: SegmentedProps<T>) {
  const name = useId()
  return (
    <fieldset disabled={disabled} className={cn('inline-flex rounded-control bg-sunken p-1 disabled:opacity-60', className)}>
      <legend className="sr-only">{label}</legend>
      {options.map(({ value: option, label: text, icon: Icon }) => (
        <label
          key={option}
          title={iconOnly ? text : undefined}
          className={cn(
            'relative inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-[0.375rem] px-3 text-sm max-[22rem]:px-2 font-semibold whitespace-nowrap text-ink-2 transition-colors select-none hover:text-ink',
            'has-checked:bg-selected has-checked:text-ink has-checked:shadow-[0_0_0_1px_var(--line-strong)]',
            'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-data-2',
          )}
        >
          <input
            type="radio"
            name={name}
            value={option}
            checked={option === value}
            onChange={() => onChange(option)}
            className="absolute inset-0 cursor-pointer opacity-0"
          />
          {Icon && <Icon aria-hidden className="size-4" />}
          <span className={cn(iconOnly && 'sr-only')}>{text}</span>
        </label>
      ))}
    </fieldset>
  )
}

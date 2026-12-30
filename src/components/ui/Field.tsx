import { ChevronDown, CircleAlert, Eye, EyeOff } from 'lucide-react'
import { useId, useState, type ComponentProps, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface FieldProps {
  label: string
  error?: string
  hint?: ReactNode
  optional?: boolean
  className?: string
}

/** Obligatorio: ningún campo de texto se queda sin ejemplo de lo que espera. */
interface WithPlaceholder {
  placeholder: string
}

interface ControlProps {
  id: string
  'aria-invalid': boolean | undefined
  'aria-describedby': string | undefined
}

export function FieldError({ id, children }: { id?: string; children?: ReactNode }) {
  if (!children) return null
  return (
    <p id={id} className="flex items-start gap-1.5 text-sm font-medium text-danger">
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      {children}
    </p>
  )
}

/** Etiqueta, ayuda y error alrededor de cualquier control. */
export function Field({
  label,
  error,
  hint,
  optional,
  className,
  children,
}: FieldProps & { children: (control: ControlProps) => ReactNode }) {
  const id = useId()
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ')
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
        {optional && <span className="font-normal text-ink-3"> (opcional)</span>}
      </label>
      {children({
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': describedBy || undefined,
      })}
      {hint && (
        <div id={`${id}-hint`} className="text-sm text-ink-3">
          {hint}
        </div>
      )}
      <FieldError id={`${id}-error`}>{error}</FieldError>
    </div>
  )
}

// 16 px mínimo: por debajo, iOS hace zoom al enfocar.
const control =
  'w-full rounded-control border border-line-strong bg-surface px-3.5 text-base text-ink transition-colors placeholder:text-ink-3 hover:border-ink-2 focus-visible:border-data-2 focus-visible:outline-offset-0 aria-invalid:border-danger'

export function TextField({
  label,
  error,
  hint,
  optional,
  className,
  ...props
}: FieldProps & WithPlaceholder & ComponentProps<'input'>) {
  return (
    <Field {...{ label, error, hint, optional, className }}>
      {(aria) => <input {...props} {...aria} className={cn(control, 'h-11')} />}
    </Field>
  )
}

export function PasswordField({
  label,
  error,
  hint,
  className,
  ...props
}: FieldProps & WithPlaceholder & ComponentProps<'input'>) {
  const [visible, setVisible] = useState(false)
  return (
    <Field {...{ label, error, hint, className }}>
      {(aria) => (
        <div className="relative">
          <input {...props} {...aria} type={visible ? 'text' : 'password'} className={cn(control, 'h-11 pr-12')} />
          <button
            type="button"
            onClick={() => setVisible((value) => !value)}
            aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-control text-ink-3 hover:text-ink"
          >
            {visible ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
          </button>
        </div>
      )}
    </Field>
  )
}

export function TextAreaField({
  label,
  error,
  hint,
  optional,
  className,
  ...props
}: FieldProps & WithPlaceholder & ComponentProps<'textarea'>) {
  return (
    <Field {...{ label, error, hint, optional, className }}>
      {(aria) => <textarea rows={4} {...props} {...aria} className={cn(control, 'min-h-28 resize-y py-2.5')} />}
    </Field>
  )
}

export function Select({ className, children, ...props }: ComponentProps<'select'>) {
  return (
    <div className={cn('relative', className)}>
      <select {...props} className={cn(control, 'h-11 appearance-none truncate pr-10')}>
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-ink-3"
      />
    </div>
  )
}

export function SelectField({
  label,
  error,
  hint,
  optional,
  className,
  children,
  ...props
}: FieldProps & ComponentProps<'select'>) {
  return (
    <Field {...{ label, error, hint, optional, className }}>
      {(aria) => (
        <Select {...props} {...aria}>
          {children}
        </Select>
      )}
    </Field>
  )
}

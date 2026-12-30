import { LoaderCircle, type LucideIcon } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router'
import { cn } from '@/lib/cn'

const variants = {
  primary: 'bg-brand text-on-brand hover:bg-brand-hover active:bg-brand-press',
  secondary: 'border border-line-strong/60 bg-surface text-ink hover:border-line-strong hover:bg-surface-2 active:bg-sunken',
  ghost: 'text-ink-2 hover:bg-sunken hover:text-ink',
  danger: 'bg-danger text-surface hover:opacity-90',
  'danger-ghost': 'text-danger hover:bg-danger-soft',
}

const sizes = {
  sm: 'h-9 gap-1.5 px-3 text-sm',
  md: 'h-11 gap-2 px-4 text-[0.9375rem]',
  lg: 'h-14 gap-2.5 px-6 text-base',
}

const iconSizes = { sm: 'size-9', md: 'size-11', lg: 'size-14' }

interface StyleProps {
  variant?: keyof typeof variants
  size?: keyof typeof sizes
  icon?: LucideIcon
}

const base =
  'inline-flex shrink-0 select-none items-center justify-center rounded-control font-semibold whitespace-nowrap transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50'

function styles({ variant = 'secondary', size = 'md' }: StyleProps, className?: string) {
  return cn(base, variants[variant], sizes[size], className)
}

type ButtonProps = ComponentProps<'button'> & StyleProps & { loading?: boolean }

export function Button({ variant, size, icon: Icon, loading, className, children, disabled, ...props }: ButtonProps) {
  return (
    <button
      type="button"
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={styles({ variant, size }, className)}
    >
      {loading ? (
        <LoaderCircle aria-hidden className="size-[1.2em] animate-spin" />
      ) : (
        Icon && <Icon aria-hidden className="size-[1.2em]" />
      )}
      {children}
    </button>
  )
}

export function ButtonLink({
  variant,
  size,
  icon: Icon,
  className,
  children,
  ...props
}: LinkProps & StyleProps & { children: ReactNode }) {
  return (
    <Link {...props} className={styles({ variant, size }, className)}>
      {Icon && <Icon aria-hidden className="size-[1.2em]" />}
      {children}
    </Link>
  )
}

type IconButtonProps = Omit<ComponentProps<'button'>, 'children'> &
  Required<Pick<StyleProps, 'icon'>> &
  Omit<StyleProps, 'icon'> & { label: string }

/** Igual que `IconButton`, pero para ir a otra pantalla: se puede abrir en pestaña nueva. */
export function IconButtonLink({
  icon: Icon,
  label,
  variant = 'ghost',
  size = 'md',
  className,
  ...props
}: Omit<LinkProps, 'children'> & Required<Pick<StyleProps, 'icon'>> & Omit<StyleProps, 'icon'> & { label: string }) {
  return (
    <Link aria-label={label} title={label} {...props} className={cn(base, variants[variant], iconSizes[size], className)}>
      <Icon aria-hidden className="size-5" />
    </Link>
  )
}

/** Botón de solo icono: `label` es obligatorio porque es su nombre accesible. */
export function IconButton({ icon: Icon, label, variant = 'ghost', size = 'md', className, ...props }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      {...props}
      className={cn(base, variants[variant], iconSizes[size], className)}
    >
      <Icon aria-hidden className="size-5" />
    </button>
  )
}

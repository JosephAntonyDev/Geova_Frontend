import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { IconButton } from './Button'

export interface DialogProps {
  open: boolean
  onClose: () => void
  title: string
  description?: ReactNode
  children?: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  /** Elemento a la izquierda del título, p. ej. un <StatusIcon />. */
  lead?: ReactNode
}

const widths = { sm: 'sm:max-w-md', md: 'sm:max-w-lg', lg: 'sm:max-w-3xl' }

/**
 * Modal sobre <dialog> nativo: el navegador atrapa el foco, cierra con Esc y lo pone en la
 * capa superior. En celular sube desde abajo, al alcance del pulgar.
 */
export function Dialog({ open, onClose, title, description, children, footer, size = 'md', lead }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-description` : undefined}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
      className={cn(
        'w-full max-w-none overflow-hidden rounded-t-card bg-surface text-ink shadow-float backdrop:bg-(--scrim) open:animate-rise',
        'max-sm:mb-0 sm:w-[calc(100%-2rem)] sm:rounded-card',
        widths[size],
      )}
    >
      {open && (
        <div className="flex max-h-[88dvh] flex-col">
          <header className="flex items-start gap-3 p-5 pb-3">
            {lead}
            <div className="min-w-0 flex-1 pt-1.5">
              <h2 id={`${id}-title`} className="type-title text-xl">
                {title}
              </h2>
              {description && (
                <div id={`${id}-description`} className="mt-1 text-ink-2">
                  {description}
                </div>
              )}
            </div>
            <IconButton icon={X} label="Cerrar" onClick={onClose} className="-mt-1 -mr-2" />
          </header>
          {children && <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">{children}</div>}
          {footer && (
            <footer className="flex flex-col-reverse gap-2 border-t border-line bg-surface-2 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:flex-row sm:justify-end">
              {footer}
            </footer>
          )}
        </div>
      )}
    </dialog>
  )
}

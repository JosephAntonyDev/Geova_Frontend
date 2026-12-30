import type { ReactNode } from 'react'
import { Alert, StatusIcon } from './Alert'
import { Button } from './Button'
import { Dialog } from './Dialog'

interface ConfirmDialogProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void
  title: string
  description: ReactNode
  /** Repite el verbo de la acción: «Eliminar proyecto», nunca «Aceptar». */
  confirmLabel: string
  tone?: 'danger' | 'warn'
  loading?: boolean
  error?: string | null
  /** Explica por qué no se puede confirmar todavía; bloquea el botón. */
  blockedReason?: ReactNode
  children?: ReactNode
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  tone = 'danger',
  loading,
  error,
  blockedReason,
  children,
}: ConfirmDialogProps) {
  const body = (children || error || blockedReason) && (
    <div className="flex flex-col gap-4">
      {children}
      {blockedReason && <Alert tone="warn">{blockedReason}</Alert>}
      {error && <Alert tone="danger">{error}</Alert>}
    </div>
  )
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title={title}
      description={description}
      lead={<StatusIcon tone={tone} />}
      footer={
        <>
          <Button onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : 'primary'}
            onClick={onConfirm}
            loading={loading}
            disabled={!!blockedReason}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {body}
    </Dialog>
  )
}

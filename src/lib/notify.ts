import { toast } from 'sonner'

interface Options {
  description?: string
  /** Acción opcional, normalmente «Deshacer». */
  action?: { label: string; onClick: () => void }
}

/** Único punto de entrada para avisos temporales. */
export const notify = {
  success: (title: string, options?: Options) => toast.success(title, options),
  error: (title: string, options?: Options) => toast.error(title, { duration: 7000, ...options }),
  info: (title: string, options?: Options) => toast.info(title, options),
}

export function errorMessage(error: unknown, fallback = 'Algo salió mal. Inténtalo de nuevo.') {
  return error instanceof Error && error.message ? error.message : fallback
}

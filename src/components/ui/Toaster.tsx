import { Toaster as Sonner } from 'sonner'
import { useMediaQuery } from '@/lib/useMediaQuery'
import { StatusIcon } from './Alert'

/** Contenedor de avisos. Se dispara desde cualquier parte con `notify`. */
export function Toaster() {
  const desktop = useMediaQuery('(min-width: 48rem)')
  return (
    <Sonner
      position={desktop ? 'bottom-right' : 'top-center'}
      gap={8}
      icons={{
        success: <StatusIcon tone="ok" size="sm" />,
        error: <StatusIcon tone="danger" size="sm" />,
        info: <StatusIcon tone="info" size="sm" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            'flex w-full items-center gap-3 rounded-control bg-navy p-3.5 text-sm text-on-navy shadow-float md:w-(--width) font-sans',
          icon: 'shrink-0',
          content: 'min-w-0 flex-1',
          title: 'font-semibold',
          description: 'text-on-navy-2',
          actionButton:
            'shrink-0 cursor-pointer rounded-md px-2.5 py-1.5 font-semibold text-brand hover:bg-navy-raised',
        },
      }}
    />
  )
}

import { LogoMark } from '@/components/brand/Logo'

export function PageLoader() {
  return (
    <div role="status" className="grid min-h-[60dvh] place-items-center">
      <LogoMark className="h-10 animate-pulse text-ink-3" />
      <span className="sr-only">Cargando</span>
    </div>
  )
}

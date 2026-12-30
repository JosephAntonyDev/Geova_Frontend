import type { ReactNode } from 'react'
import { Logo } from '@/components/brand/Logo'
import { cn } from '@/lib/cn'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { EquipmentStage } from './EquipmentStage'

interface AuthLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
  footer: ReactNode
  /** En formularios largos la foto del equipo se oculta en celular. */
  long?: boolean
}

export function AuthLayout({ title, subtitle, children, footer, long }: AuthLayoutProps) {
  useDocumentTitle(title)
  return (
    <div className="grid min-h-dvh bg-surface max-rail:grid-rows-[auto_1fr] rail:grid-cols-[minmax(0,1.15fr)_minmax(26rem,1fr)]">
      <EquipmentStage className={cn('h-52 rail:sticky rail:top-0 rail:h-dvh', long && 'max-rail:hidden')} />
      <main className="flex flex-col px-5 py-7 sm:px-10 rail:justify-center rail:py-10">
        <div className="mx-auto w-full max-w-md">
          <Logo className="h-10 rail:h-12" />
          <h1 className="type-display mt-7 text-3xl rail:mt-10 rail:text-4xl">{title}</h1>
          <p className="mt-2 text-ink-2">{subtitle}</p>
          <div className="mt-6">{children}</div>
          <p className="mt-6 text-ink-2">{footer}</p>
        </div>
      </main>
    </div>
  )
}

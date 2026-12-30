import { Suspense } from 'react'
import { Link, Outlet } from 'react-router'
import { paths } from '@/app/paths'
import { Logo } from '@/components/brand/Logo'
import { DeviceDialog } from '@/features/device/DeviceDialog'
import { BottomNav } from './BottomNav'
import { PageLoader } from './PageLoader'
import { Sidebar } from './Sidebar'

export function AppShell() {
  return (
    <div id="app-shell" className="flex">
      <a
        href="#contenido"
        className="fixed top-2 left-2 z-50 -translate-y-20 rounded-control bg-brand px-4 py-2 font-semibold text-on-brand focus:translate-y-0"
      >
        Saltar al contenido
      </a>
      <Sidebar />
      <main id="contenido" tabIndex={-1} className="min-w-0 flex-1 outline-none">
        <Link
          to={paths.home}
          aria-label="Geova, ir al inicio"
          className="flex h-14 items-center bg-navy px-4 pt-[env(safe-area-inset-top)] text-on-navy box-content rail:hidden"
        >
          <Logo className="h-9" />
        </Link>
        <div className="mx-auto max-w-7xl px-4 pt-5 pb-28 sm:px-6 rail:px-8 rail:pt-8 rail:pb-12">
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </div>
      </main>
      <BottomNav />
      <DeviceDialog />
    </div>
  )
}

/** Medir ocupa toda la pantalla: sin menús que distraigan ni toques accidentales. */
export function FocusShell() {
  return (
    <>
      <Outlet />
      <DeviceDialog />
    </>
  )
}

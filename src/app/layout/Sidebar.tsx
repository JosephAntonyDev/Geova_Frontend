import { FolderOpen, House, LogOut, PanelLeftClose, PanelLeftOpen, Plus, type LucideIcon } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { Link, NavLink } from 'react-router'
import { paths } from '@/app/paths'
import { Logo, LogoMark } from '@/components/brand/Logo'
import { useCurrentUser, useSession } from '@/features/auth/session'
import { DEVICE_LABEL, useDevice } from '@/features/device/device'
import { DeviceDot } from '@/features/device/DeviceDot'
import { usePreferences } from '@/features/profile/preferences'
import { cn } from '@/lib/cn'
import { useMediaQuery } from '@/lib/useMediaQuery'
import { Avatar } from './Avatar'

const links = [
  { to: paths.home, label: 'Inicio', icon: House },
  { to: paths.projects, label: 'Proyectos', icon: FolderOpen },
]

/** Barra completa en pantallas anchas; en tabletas y en el equipo, un riel con iconos rotulados. */
export function Sidebar() {
  const user = useCurrentUser()
  const signOut = useSession((state) => state.signOut)
  const client = useQueryClient()
  const { status, setDialogOpen } = useDevice()
  const { sidebarCollapsed, toggleSidebar } = usePreferences()
  const wide = useMediaQuery('(min-width: 75rem)')
  const full = wide && !sidebarCollapsed

  const item = cn(
    'relative flex w-full items-center rounded-control font-medium text-on-navy-2 transition-colors hover:bg-navy-raised hover:text-on-navy',
    full ? 'h-11 gap-3 px-3' : 'min-h-14 flex-col justify-center gap-1 px-1 py-2 text-center text-[0.6875rem] leading-tight',
  )

  return (
    <aside
      className={cn(
        'sticky top-0 hidden h-dvh shrink-0 flex-col gap-6 overflow-y-auto bg-navy py-5 text-on-navy rail:flex',
        full ? 'w-60 px-3' : 'w-23 px-2',
      )}
    >
      <Link to={paths.home} aria-label="Geova, ir al inicio" className={cn('rounded-control', full ? 'px-3' : 'mx-auto')}>
        {full ? <Logo className="h-11" /> : <LogoMark className="h-9" />}
      </Link>

      <Link
        to={paths.newProject}
        className={cn(
          'flex items-center justify-center rounded-control bg-brand font-semibold text-on-brand transition-colors hover:bg-brand-hover active:bg-brand-press',
          full ? 'h-11 gap-2' : 'min-h-14 flex-col gap-1 text-[0.6875rem] leading-tight',
        )}
      >
        <Plus aria-hidden className="size-5" />
        {full ? 'Nuevo proyecto' : 'Nuevo'}
      </Link>

      <nav aria-label="Principal" className="flex flex-col gap-1">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === paths.home}
            className={({ isActive }) => cn(item, isActive && 'bg-navy-raised font-semibold text-on-navy [&_svg]:text-brand')}
          >
            <Icon aria-hidden className="size-5" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-1">
        <button type="button" onClick={() => setDialogOpen(true)} className={item}>
          <span className="grid size-5 place-items-center">
            <DeviceDot />
          </span>
          {full ? DEVICE_LABEL[status] : 'Equipo'}
        </button>
        {wide && (
          <SidebarButton
            className={item}
            icon={full ? PanelLeftClose : PanelLeftOpen}
            onClick={toggleSidebar}
            label={full ? 'Contraer menú' : 'Ampliar'}
          />
        )}
        <div className={cn('mt-3 flex border-t border-navy-line pt-3', full ? 'items-center gap-1' : 'flex-col gap-1')}>
          <NavLink
            to={paths.profile}
            className={({ isActive }) =>
              cn(item, 'min-w-0 text-on-navy', full && 'h-auto flex-1 py-2', isActive && 'bg-navy-raised')
            }
          >
            <Avatar user={user} />
            {full ? (
              <span className="min-w-0 text-left leading-tight">
                <span className="block truncate font-semibold">
                  {user.firstName} {user.lastName}
                </span>
                <span className="text-sm text-on-navy-2">Tu perfil</span>
              </span>
            ) : (
              'Perfil'
            )}
          </NavLink>
          <button
            type="button"
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
            onClick={() => {
              signOut()
              client.clear()
            }}
            className={cn(item, full && 'w-11 justify-center px-0')}
          >
            <LogOut aria-hidden className="size-5 shrink-0" />
            {!full && 'Salir'}
          </button>
        </div>
      </div>
    </aside>
  )
}

function SidebarButton({
  icon: Icon,
  label,
  onClick,
  className,
}: {
  icon: LucideIcon
  label: string
  onClick: () => void
  className: string
}) {
  return (
    <button type="button" onClick={onClick} className={className}>
      <Icon aria-hidden className="size-5" />
      {label}
    </button>
  )
}

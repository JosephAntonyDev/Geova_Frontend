import { FolderOpen, House, Plus, UserRound } from 'lucide-react'
import { NavLink } from 'react-router'
import { paths } from '@/app/paths'
import { useDevice } from '@/features/device/device'
import { DeviceDot } from '@/features/device/DeviceDot'
import { cn } from '@/lib/cn'

const item =
  'flex h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium text-ink-3 transition-colors'
const active = ({ isActive }: { isActive: boolean }) => cn(item, isActive && 'font-semibold text-ink [&_svg]:text-brand-text')

/** Navegación de celular: todo queda al alcance del pulgar cuando la otra mano sostiene el equipo. */
export function BottomNav() {
  const setDialogOpen = useDevice((state) => state.setDialogOpen)
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-surface pb-safe rail:hidden"
    >
      <NavLink to={paths.home} end className={active}>
        <House aria-hidden className="size-6" />
        Inicio
      </NavLink>
      <NavLink to={paths.projects} end className={active}>
        <FolderOpen aria-hidden className="size-6" />
        Proyectos
      </NavLink>
      <NavLink to={paths.newProject} aria-label="Nuevo proyecto" className="flex flex-1 items-center justify-center">
        <span className="shape-octagon grid size-13 place-items-center bg-brand text-on-brand active:bg-brand-press">
          <Plus aria-hidden className="size-7" strokeWidth={2.5} />
        </span>
      </NavLink>
      <button type="button" onClick={() => setDialogOpen(true)} className={item}>
        <span className="grid size-6 place-items-center">
          <DeviceDot className="size-3" />
        </span>
        Equipo
      </button>
      <NavLink to={paths.profile} className={active}>
        <UserRound aria-hidden className="size-6" />
        Perfil
      </NavLink>
    </nav>
  )
}

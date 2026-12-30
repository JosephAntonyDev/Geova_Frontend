import { Navigate, Outlet, useLocation } from 'react-router'
import { useSession } from '@/features/auth/session'
import { paths } from './paths'

export function RequireAuth() {
  const user = useSession((state) => state.user)
  const location = useLocation()
  return user ? <Outlet /> : <Navigate to={paths.login} state={{ from: location.pathname }} replace />
}

export function GuestOnly() {
  const user = useSession((state) => state.user)
  const { state } = useLocation() as { state: { from?: string } | null }
  return user ? <Navigate to={state?.from ?? paths.home} replace /> : <Outlet />
}

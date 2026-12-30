import { Outlet, ScrollRestoration } from 'react-router'
import { Toaster } from '@/components/ui/Toaster'
import { useThemeSync } from './useThemeSync'

export function Root() {
  useThemeSync()
  return (
    <>
      <Outlet />
      <Toaster />
      <ScrollRestoration />
    </>
  )
}

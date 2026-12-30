import type { ComponentType } from 'react'
import { createBrowserRouter, type RouteObject } from 'react-router'
import { CrashPage, NotFoundPage } from './ErrorPages'
import { GuestOnly, RequireAuth } from './guards'
import { AppShell, FocusShell } from './layout/AppShell'
import { PageLoader } from './layout/PageLoader'
import { paths } from './paths'
import { Root } from './Root'

/** Cada pantalla se descarga hasta que se abre. */
const page = (path: string, load: () => Promise<{ default: ComponentType }>): RouteObject => ({
  path,
  lazy: async () => ({ Component: (await load()).default }),
})

export const router = createBrowserRouter([
  {
    Component: Root,
    ErrorBoundary: CrashPage,
    HydrateFallback: PageLoader,
    children: [
      {
        Component: GuestOnly,
        children: [
          page(paths.login, () => import('@/features/auth/LoginPage')),
          page(paths.register, () => import('@/features/auth/RegisterPage')),
        ],
      },
      {
        Component: RequireAuth,
        children: [
          {
            Component: AppShell,
            children: [
              page(paths.home, () => import('@/features/home/HomePage')),
              page(paths.projects, () => import('@/features/projects/ProjectsPage')),
              page(paths.newProject, () => import('@/features/projects/NewProjectPage')),
              page(paths.project(':id'), () => import('@/features/projects/ProjectPage')),
              page(paths.editProject(':id'), () => import('@/features/projects/EditProjectPage')),
              page(paths.relief(':id'), () => import('@/features/relief/ReliefPage')),
              page(paths.profile, () => import('@/features/profile/ProfilePage')),
              // Catálogo del kit de UI, solo mientras se desarrolla
              ...(import.meta.env.DEV ? [page(paths.kit, () => import('@/app/KitPage'))] : []),
              { path: '*', Component: NotFoundPage },
            ],
          },
          {
            Component: FocusShell,
            children: [page(paths.measure(':id'), () => import('@/features/measure/MeasurePage'))],
          },
        ],
      },
    ],
  },
])

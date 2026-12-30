import { isRouteErrorResponse, useRouteError } from 'react-router'
import { StatusIcon } from '@/components/ui/Alert'
import { Button, ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/states'
import { buildPlan } from '@/components/site-plan/geometry'
import { SitePlanThumb } from '@/components/site-plan/SitePlan'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { paths } from './paths'

const lostPlan = buildPlan('quad', { north: 6, east: 4 })

export function NotFoundPage() {
  useDocumentTitle('Página no encontrada')
  return (
    <div className="grid min-h-[80dvh] place-items-center">
      <EmptyState
        page
        visual={<SitePlanThumb plan={lostPlan} shape="quad" className="w-64 max-w-full rounded-card" />}
        title="Aquí no hay ningún terreno"
        action={
          <ButtonLink variant="primary" to={paths.projects}>
            Ver proyectos
          </ButtonLink>
        }
      >
        La dirección no existe o el proyecto se eliminó.
      </EmptyState>
    </div>
  )
}

/** Última red: cualquier error no controlado de una pantalla cae aquí en lugar de dejarla en blanco. */
export function CrashPage() {
  const error = useRouteError()
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />
  return (
    <div className="grid min-h-dvh place-items-center">
      <EmptyState
        page
        visual={<StatusIcon tone="danger" size="lg" />}
        title="Esta pantalla dejó de responder"
        action={
          <>
            <Button variant="primary" onClick={() => window.location.reload()}>
              Recargar
            </Button>
            {/* Navegación completa a propósito: reinicia el estado de la app */}
            <Button onClick={() => window.location.assign(paths.home)}>Ir al inicio</Button>
          </>
        }
      >
        Tus proyectos están guardados. Recarga para continuar.
      </EmptyState>
    </div>
  )
}

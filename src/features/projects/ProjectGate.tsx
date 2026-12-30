import type { ReactNode } from 'react'
import { useParams } from 'react-router'
import { NotFoundPage } from '@/app/ErrorPages'
import { PageLoader } from '@/app/layout/PageLoader'
import { ErrorState } from '@/components/ui/states'
import { useProject } from './queries'
import type { Project } from './types'

/** Resuelve carga, error y «no existe» para toda pantalla que dependa de un proyecto. */
export function ProjectGate({ children }: { children: (project: Project) => ReactNode }) {
  const { id = '' } = useParams()
  const { data: project, isPending, error, refetch } = useProject(id)
  if (isPending) return <PageLoader />
  if (error) return <ErrorState title="No pudimos abrir el proyecto" error={error} onRetry={refetch} />
  if (!project) return <NotFoundPage />
  return children(project)
}

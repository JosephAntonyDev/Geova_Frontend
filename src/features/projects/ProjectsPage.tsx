import { LayoutGrid, List, Map, Plus, Search } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { paths } from '@/app/paths'
import { buildPlan } from '@/components/site-plan/geometry'
import { SitePlanThumb } from '@/components/site-plan/SitePlan'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Select } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { Segmented } from '@/components/ui/Segmented'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states'
import { plural } from '@/lib/format'
import { useMediaQuery } from '@/lib/useMediaQuery'
import { STATUS_LABEL } from './progress'
import { ProjectCard, ProjectCardSkeleton, ProjectRow } from './ProjectCard'
import { useProjects } from './queries'
import { CATEGORIES } from './types'
import { useProjectFilters } from './useProjectFilters'

const ProjectsMap = lazy(() => import('./ProjectsMap'))

const VIEWS = [
  { value: 'croquis', label: 'Ver croquis', icon: LayoutGrid },
  { value: 'lista', label: 'Ver lista', icon: List },
  { value: 'mapa', label: 'Ver mapa', icon: Map },
] as const

const grid = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4'

export default function ProjectsPage() {
  const { data: projects = [], isPending, error, refetch } = useProjects()
  const { filters, set, apply, active, clear } = useProjectFilters()
  const visible = apply(projects)
  const mobile = useMediaQuery('(max-width: 47.99rem)')

  function results() {
    if (isPending) {
      return (
        <div className={grid}>
          {Array.from({ length: 6 }, (_, index) => (
            <ProjectCardSkeleton key={index} />
          ))}
        </div>
      )
    }
    if (error) return <ErrorState title="No pudimos cargar tus proyectos" error={error} onRetry={refetch} />
    if (!projects.length) {
      return (
        <EmptyState
          visual={<SitePlanThumb plan={buildPlan('quad', {})} shape="quad" className="w-60 rounded-card" />}
          title="Tu primer terreno empieza aquí"
          action={
            <ButtonLink variant="primary" icon={Plus} to={paths.newProject}>
              Nuevo proyecto
            </ButtonLink>
          }
        >
          Registra dónde está y qué se va a construir. Después lo mides lado por lado.
        </EmptyState>
      )
    }
    if (!visible.length) {
      return (
        <EmptyState title="Ningún proyecto coincide" action={<Button onClick={clear}>Quitar filtros</Button>}>
          Revisa la búsqueda o prueba con otro estado o categoría.
        </EmptyState>
      )
    }
    if (filters.view === 'mapa') {
      return (
        <Suspense fallback={<Skeleton className="h-96 rounded-card" />}>
          <ProjectsMap projects={visible} />
        </Suspense>
      )
    }
    if (filters.view === 'lista') {
      return (
        <Card>
          <ul className="divide-y divide-line">
            {visible.map((project) => (
              <ProjectRow key={project.id} project={project} />
            ))}
          </ul>
        </Card>
      )
    }
    return (
      <div className={grid}>
        {visible.map((project) => (
          <ProjectCard key={project.id} project={project} />
        ))}
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title="Proyectos"
        actions={
          // En móvil ese botón ya está al centro de la barra inferior.
          !mobile && (
            <ButtonLink variant="primary" icon={Plus} to={paths.newProject}>
              Nuevo proyecto
            </ButtonLink>
          )
        }
      />
      {!error && (isPending || projects.length > 0) && (
        <div role="search" className="mb-5 flex flex-wrap items-center gap-2">
          <div className="relative min-w-56 flex-[1_1_16rem]">
            <Search aria-hidden className="pointer-events-none absolute top-3 left-3 size-5 text-ink-3" />
            <input
              type="search"
              aria-label="Buscar proyectos"
              placeholder="Buscar por nombre o descripción"
              value={filters.q}
              onChange={(event) => set('q', event.target.value)}
              className="h-11 w-full rounded-control border border-line-strong bg-surface pr-3 pl-10 text-base placeholder:text-ink-3 hover:border-ink-2"
            />
          </div>
          <div className="grid flex-[1_1_18rem] grid-cols-2 gap-2">
            <Select aria-label="Estado" value={filters.status} onChange={(event) => set('estado', event.target.value)}>
              <option value="">Todo estado</option>
              {Object.entries(STATUS_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Categoría"
              value={filters.category}
              onChange={(event) => set('categoria', event.target.value)}
            >
              <option value="">Toda categoría</option>
              {CATEGORIES.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </Select>
          </div>
          <div className="flex flex-[1_1_18rem] items-center gap-2">
            <Select
              aria-label="Ordenar por"
              value={filters.sort}
              onChange={(event) => set('orden', event.target.value)}
              className="min-w-0 flex-1"
            >
              <option value="recientes">Más recientes</option>
              <option value="antiguos">Más antiguos</option>
              <option value="nombre">Nombre, A a Z</option>
              <option value="area">Mayor área</option>
            </Select>
            <Segmented
              iconOnly
              label="Forma de ver los proyectos"
              options={VIEWS}
              value={filters.view}
              onChange={(view) => set('vista', view)}
            />
          </div>
          <p aria-live="polite" className={active && visible.length > 0 ? 'w-full text-sm text-ink-3' : 'sr-only'}>
            {isPending ? 'Cargando…' : plural(visible.length, 'proyecto coincide', 'proyectos coinciden')}
            {active && visible.length > 0 && (
              <button
                type="button"
                onClick={clear}
                className="ml-2 min-h-9 font-semibold text-brand-text underline underline-offset-4"
              >
                Quitar filtros
              </button>
            )}
          </p>
        </div>
      )}
      {results()}
    </>
  )
}

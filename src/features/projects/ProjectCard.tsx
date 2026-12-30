import { Link } from 'react-router'
import { paths } from '@/app/paths'
import { SitePlanThumb } from '@/components/site-plan/SitePlan'
import { Skeleton } from '@/components/ui/states'
import { format, plural } from '@/lib/format'
import { progressOf } from './progress'
import { StatusBadge } from './StatusBadge'
import type { Project } from './types'

/** Lo más útil que se puede decir de un proyecto en una línea: su área o cuánto falta. */
export function ProjectSummary({ project }: { project: Project }) {
  const { plan } = progressOf(project)
  if (plan.area) return <span className="type-reading text-2xl">{format.area(plan.area)}</span>
  return (
    <span className="text-ink-2">
      {plan.measured ? `${plan.measured} de ${plural(plan.total, 'lado', 'lados')}` : 'Aún sin lecturas'}
    </span>
  )
}

export function ProjectCard({ project }: { project: Project }) {
  const { plan, status } = progressOf(project)
  return (
    <article className="group relative flex flex-col overflow-hidden rounded-card border border-line bg-surface transition-colors hover:border-line-strong has-focus-visible:border-data-2">
      <div className="relative">
        {project.photo ? (
          <>
            <img src={project.photo} alt="" loading="lazy" className="aspect-8/5 w-full bg-sunken object-cover" />
            <SitePlanThumb
              plan={plan}
              shape={project.shape}
              className="absolute right-2.5 bottom-2.5 w-30 rounded-control bg-surface bg-none shadow-float"
            />
          </>
        ) : (
          <SitePlanThumb plan={plan} shape={project.shape} className="aspect-8/5 w-full" />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 border-t border-line p-4">
        <div>
          <h3 className="type-title text-lg">
            {/* Toda la tarjeta es clicable, pero hay un solo enlace para el teclado */}
            <Link to={paths.project(project.id)} className="outline-none after:absolute after:inset-0">
              {project.name}
            </Link>
          </h3>
          <p className="text-sm text-ink-3">
            {project.category}, {format.ago(project.createdAt)}
          </p>
        </div>
        <div className="mt-auto flex min-h-7 items-end justify-between gap-2">
          <ProjectSummary project={project} />
          <StatusBadge status={status} />
        </div>
      </div>
    </article>
  )
}

export function ProjectRow({ project }: { project: Project }) {
  const { plan, status } = progressOf(project)
  return (
    <li className="relative flex items-center gap-3 p-3 transition-colors hover:bg-surface-2 sm:gap-4 sm:px-4">
      <SitePlanThumb plan={plan} shape={project.shape} className="h-12 w-18 shrink-0 rounded-control sm:h-14 sm:w-22" />
      <div className="min-w-0 flex-1">
        <Link
          to={paths.project(project.id)}
          className="line-clamp-2 leading-snug font-semibold after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-data-2"
        >
          {project.name}
        </Link>
        <p className="mt-0.5 text-sm text-ink-3">
          {project.category}, {format.ago(project.createdAt)}
        </p>
      </div>
      <div className="w-36 text-right max-sm:hidden [&_.type-reading]:text-xl">
        <ProjectSummary project={project} />
      </div>
      <div className="flex justify-end sm:w-32">
        <StatusBadge status={status} />
      </div>
    </li>
  )
}

export function ProjectCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-card border border-line bg-surface">
      <Skeleton className="aspect-8/5 rounded-none" />
      <div className="flex flex-col gap-3 border-t border-line p-4">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="mt-1 h-7 w-1/3" />
      </div>
    </div>
  )
}

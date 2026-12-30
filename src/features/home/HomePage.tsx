import { ArrowRight, Crosshair, Play, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { paths } from '@/app/paths'
import surveyor from '@/assets/fotos/topografo.webp'
import { ColumnChart } from '@/components/charts/ColumnChart'
import { SitePlan } from '@/components/site-plan/SitePlan'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { Dialog } from '@/components/ui/Dialog'
import { PageHeader } from '@/components/ui/PageHeader'
import { ErrorState, Skeleton } from '@/components/ui/states'
import { useCurrentUser } from '@/features/auth/session'
import { MeasureSteps } from '@/features/measure/MeasureSteps'
import { missingText, progressOf } from '@/features/projects/progress'
import { ProjectCard, ProjectCardSkeleton } from '@/features/projects/ProjectCard'
import { useProjects } from '@/features/projects/queries'
import type { Project } from '@/features/projects/types'
import { format, plural } from '@/lib/format'

export default function HomePage() {
  const user = useCurrentUser()
  const { data: projects, isPending, error, refetch } = useProjects()
  const area = projects?.reduce((sum, project) => sum + (progressOf(project).plan.area ?? 0), 0) ?? 0

  return (
    <>
      <PageHeader title={`Hola, ${user.firstName}`}>
        {projects && projects.length > 0 && (
          <span>
            Llevas {plural(projects.length, 'proyecto', 'proyectos')} y {format.area(area)} medidos.
          </span>
        )}
      </PageHeader>

      {error ? (
        <ErrorState title="No pudimos cargar tus proyectos" error={error} onRetry={refetch} />
      ) : (
        <>
          <div className="grid gap-5 wide:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
            {isPending ? <Skeleton className="h-80 rounded-card" /> : <NextStep projects={projects} />}
            {isPending ? <Skeleton className="h-80 rounded-card" /> : <WeekCard projects={projects} />}
          </div>

          {(isPending || projects.length > 0) && (
            <section aria-labelledby="recientes" className="mt-9">
              <header className="mb-3 flex items-center justify-between gap-4">
                <h2 id="recientes" className="type-title text-xl">
                  Proyectos recientes
                </h2>
                <Link
                  to={paths.projects}
                  className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-brand-text hover:underline"
                >
                  Ver todos
                  <ArrowRight aria-hidden className="size-4" />
                </Link>
              </header>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {isPending
                  ? [0, 1, 2].map((index) => <ProjectCardSkeleton key={index} />)
                  : projects.slice(0, 3).map((project) => <ProjectCard key={project.id} project={project} />)}
              </div>
            </section>
          )}
          <HowItWorks />
        </>
      )}
    </>
  )
}

/** Primero lo que está a medias, luego lo que no se ha empezado y al final lo más reciente. */
function pickNext(projects: Project[]) {
  const withStatus = (...wanted: string[]) =>
    projects.find((project) => wanted.includes(progressOf(project).status))
  return withStatus('progress', 'review') ?? withStatus('pending')
}

function NextStep({ projects }: { projects: Project[] }) {
  const project = pickNext(projects)
  const shown = project ?? projects[0]
  const progress = shown && progressOf(shown)

  const content = !project
    ? {
        title: shown ? 'Todo está medido' : 'Mide tu primer terreno',
        text: shown
          ? 'No tienes linderos pendientes. Registra el siguiente terreno cuando quieras.'
          : 'Registra dónde está, lleva el equipo y captura cada lado. El croquis se dibuja solo.',
      }
    : progress!.status === 'pending'
      ? { title: project.name, text: 'Está registrado y listo para su primera lectura.' }
      : {
          title: project.name,
          text: progress!.status === 'review' ? 'Las medidas no cierran. Repite un lindero.' : `${missingText(project, progress!.missing)}.`,
        }

  return (
    <section
      data-theme="dark"
      aria-label="Siguiente paso"
      className="grid overflow-hidden rounded-card bg-navy text-ink sm:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]"
    >
      <div className="flex flex-col items-start justify-between gap-8 p-5 sm:p-7">
        <div>
          <h2 className="type-display text-3xl sm:text-4xl">{content.title}</h2>
          <p className="mt-3 text-lg text-ink-2">{content.text}</p>
        </div>
        {project ? (
          <ButtonLink variant="primary" size="lg" icon={Crosshair} to={paths.measure(project.id)} className="max-sm:w-full">
            {progress!.status === 'pending' ? 'Medir terreno' : 'Continuar midiendo'}
          </ButtonLink>
        ) : (
          <ButtonLink variant="primary" size="lg" icon={Plus} to={paths.newProject} className="max-sm:w-full">
            Nuevo proyecto
          </ButtonLink>
        )}
      </div>
      {shown && progress ? (
        <SitePlan
          plan={progress.plan}
          shape={shown.shape}
          compact
          className="h-60 border-navy-line max-sm:order-first max-sm:border-b sm:h-auto sm:min-h-80 sm:border-l"
        />
      ) : (
        <img src={surveyor} alt="" className="h-60 w-full object-cover object-left max-sm:order-first sm:h-full sm:min-h-80" />
      )}
    </section>
  )
}

const weekday = new Intl.DateTimeFormat('es-MX', { weekday: 'short' })
const weekdayLong = new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric' })

function WeekCard({ projects }: { projects: Project[] }) {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setDate(date.getDate() - 6 + index)
    const count = projects.filter((project) => new Date(project.createdAt).toDateString() === date.toDateString()).length
    return { date, count }
  })
  const total = days.reduce((sum, day) => sum + day.count, 0)
  return (
    <Card className="flex flex-col">
      <CardHeader title="Últimos 7 días" note={`${plural(total, 'proyecto creado', 'proyectos creados')}`} />
      <ColumnChart
        label="Proyectos creados por día"
        className="mx-4 mb-5 h-44 sm:mx-5 wide:h-auto wide:min-h-44 wide:flex-1"
        columns={days.map(({ date, count }, index) => ({
          label: index === 6 ? 'hoy' : weekday.format(date),
          description: `${weekdayLong.format(date)}: ${plural(count, 'proyecto', 'proyectos')}`,
          value: count,
          display: count ? String(count) : '',
        }))}
      />
    </Card>
  )
}

/** Qué se hace en campo, para quien abre Geova por primera vez. */
function HowItWorks() {
  const [open, setOpen] = useState(false)
  return (
    <section aria-labelledby="como" className="mt-9">
      <header className="mb-3 flex items-center justify-between gap-4">
        <h2 id="como" className="type-title text-xl">
          Así se mide un terreno
        </h2>
        <Button variant="ghost" icon={Play} onClick={() => setOpen(true)} className="-mr-2 text-brand-text">
          Ver video
        </Button>
      </header>
      <Card className="p-4 sm:p-5">
        <MeasureSteps />
      </Card>
      <Dialog open={open} onClose={() => setOpen(false)} title="El equipo en acción" size="lg">
        <iframe
          className="aspect-video w-full rounded-control bg-navy"
          src="https://www.youtube-nocookie.com/embed/iOZG-GAH7tY?autoplay=1"
          title="Video promocional de Geova"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </Dialog>
    </section>
  )
}

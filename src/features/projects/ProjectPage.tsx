import { Crosshair, Pencil, Trash2, Waves } from 'lucide-react'
import { useState } from 'react'
import { Marker } from 'react-leaflet'
import { paths } from '@/app/paths'
import { LineChart } from '@/components/charts/LineChart'
import { BaseMap } from '@/components/map/BaseMap'
import { pin } from '@/components/map/pin'
import { SitePlan } from '@/components/site-plan/SitePlan'
import { Alert } from '@/components/ui/Alert'
import { ButtonLink, IconButton, IconButtonLink } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { EmptyState } from '@/components/ui/states'
import { reliefStats, toHeights } from '@/features/relief/relief'
import { format } from '@/lib/format'
import { ConditionsCard } from './ConditionsCard'
import { DeleteProjectDialog } from './DeleteProjectDialog'
import { missingText, progressOf } from './progress'
import { ProjectGate } from './ProjectGate'
import { ReadingsCard } from './ReadingsCard'
import { StatusBadge } from './StatusBadge'
import type { Project } from './types'

export default function ProjectPage() {
  return <ProjectGate>{(project) => <ProjectDetail project={project} />}</ProjectGate>
}

const measureLabel = {
  pending: 'Medir terreno',
  progress: 'Continuar midiendo',
  review: 'Volver a medir',
  done: 'Volver a medir',
}

function ProjectDetail({ project }: { project: Project }) {
  const [deleting, setDeleting] = useState(false)
  const { plan, status, missing } = progressOf(project)
  const done = status === 'done'

  return (
    <>
      <PageHeader
        title={project.name}
        back={{ to: paths.projects, label: 'Proyectos' }}
        actions={
          <>
            <ButtonLink
              variant={done ? 'secondary' : 'primary'}
              icon={Crosshair}
              to={paths.measure(project.id)}
              className="max-sm:flex-1"
            >
              {measureLabel[status]}
            </ButtonLink>
            <IconButtonLink
              variant="secondary"
              icon={Pencil}
              label="Editar proyecto"
              to={paths.editProject(project.id)}
            />
            <IconButton
              variant="secondary"
              icon={Trash2}
              label="Eliminar proyecto"
              className="hover:text-danger"
              onClick={() => setDeleting(true)}
            />
          </>
        }
      >
        <StatusBadge status={status} />
        <span>{project.category}</span>
        <span className="text-ink-3">Creado el {format.date(project.createdAt)}</span>
      </PageHeader>

      <div className="grid gap-5 wide:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Card className="flex flex-col overflow-hidden">
          {status === 'progress' && (
            <Alert tone="warn" className="rounded-none">
              {missingText(project, missing)} para calcular el área.
            </Alert>
          )}
          {status === 'review' && (
            <Alert tone="danger" title="Con estas medidas el terreno no cierra" className="rounded-none">
              Un lindero mide más que todos los demás juntos. Revisa las lecturas y repite la que no corresponda.
            </Alert>
          )}
          <SitePlan plan={plan} shape={project.shape} className="h-80 sm:h-108 wide:h-auto wide:min-h-108 wide:flex-1" />
          <dl className="grid grid-cols-3 divide-x divide-line border-t border-line">
            {[
              ['Área', plan.area ? format.area(plan.area) : 'Pendiente'],
              ['Perímetro', plan.perimeter ? format.meters(plan.perimeter) : 'Pendiente'],
              ['Linderos', `${plan.measured} de ${plan.total}`],
            ].map(([term, value]) => (
              <div key={term} className="p-3 sm:px-5 sm:py-4">
                <dt className="text-sm text-ink-3">{term}</dt>
                <dd className="type-reading mt-1 text-lg sm:text-2xl">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card className="flex flex-col overflow-hidden">
          {project.photo && (
            <img src={project.photo} alt={`Foto de ${project.name}`} className="aspect-video w-full object-cover" />
          )}
          <div className="p-4 sm:p-5">
            <h2 className="type-title text-lg">Sobre el terreno</h2>
            <p className="mt-2 text-ink-2">{project.description}</p>
          </div>
          <div className="mt-auto h-64 border-t border-line wide:flex-1">
            <BaseMap
              key={`${project.lat},${project.lng}`}
              center={project}
              zoom={15}
              scrollWheelZoom={false}
              dragging={!('ontouchstart' in window)}
            >
              <Marker position={project} icon={pin} alt={`Ubicación de ${project.name}`} />
            </BaseMap>
          </div>
          <p className="border-t border-line px-4 py-3 text-sm text-ink-3 tabular-nums sm:px-5">
            {format.coordinates(project.lat, project.lng)}
          </p>
        </Card>
      </div>

      <div className="mt-5 flex flex-col gap-5">
        {project.readings.length > 0 && (
          <>
            <ReadingsCard project={project} />
            <ConditionsCard project={project} />
          </>
        )}
        <ReliefCard project={project} />
      </div>
      <DeleteProjectDialog project={project} open={deleting} onClose={() => setDeleting(false)} />
    </>
  )
}

function ReliefCard({ project }: { project: Project }) {
  const stats = project.relief && reliefStats(project.relief.points)
  if (!project.relief || !stats) {
    return (
      <Card>
        <EmptyState
          className="py-10"
          visual={<Waves aria-hidden className="size-8 text-ink-3" />}
          title="El suelo aún no se ha recorrido"
          action={
            <ButtonLink to={paths.relief(project.id)} icon={Waves}>
              Medir relieve
            </ButtonLink>
          }
        >
          Pasa el sensor ultrasónico sobre el terreno para encontrar montículos y zanjas.
        </EmptyState>
      </Card>
    )
  }
  const { heights } = toHeights(project.relief.points)
  return (
    <Card>
      <CardHeader
        title={`Desnivel de ${format.centimeters(stats.span)}`}
        note={`Altura del suelo respecto al promedio, en ${stats.count} puntos`}
        action={
          <ButtonLink size="sm" to={paths.relief(project.id)}>
            Ver relieve
          </ButtonLink>
        }
      />
      <LineChart
        label="Perfil del suelo"
        data={heights.map((height, index) => ({ label: `Punto ${index + 1}`, value: height }))}
        format={format.signedCentimeters}
        formatTick={(value) => `${value} cm`}
        baseline={0}
        xLabels={['Punto 1', `Punto ${stats.count}`]}
        className="mx-3 mb-3"
      />
    </Card>
  )
}

import { latLngBounds } from 'leaflet'
import { Marker, Popup } from 'react-leaflet'
import { ButtonLink } from '@/components/ui/Button'
import { paths } from '@/app/paths'
import { BaseMap } from '@/components/map/BaseMap'
import { pin } from '@/components/map/pin'
import { ProjectSummary } from './ProjectCard'
import type { Project } from './types'

export default function ProjectsMap({ projects }: { projects: Project[] }) {
  const bounds = latLngBounds(projects.map(({ lat, lng }) => [lat, lng])).pad(0.2)
  return (
    <div className="h-[calc(100dvh-20rem)] min-h-96 overflow-hidden rounded-card border border-line">
      {/* La clave recrea el mapa cuando cambian los filtros, para volver a encuadrar */}
      <BaseMap key={projects.map((project) => project.id).join()} bounds={bounds} boundsOptions={{ maxZoom: 15 }}>
        {projects.map((project) => (
          <Marker key={project.id} position={project} icon={pin} alt={project.name}>
            <Popup minWidth={200}>
              <strong className="type-title block text-base">{project.name}</strong>
              <div className="mt-1 mb-3">
                <ProjectSummary project={project} />
              </div>
              <ButtonLink to={paths.project(project.id)} size="sm" className="w-full text-ink!">
                Abrir proyecto
              </ButtonLink>
            </Popup>
          </Marker>
        ))}
      </BaseMap>
    </div>
  )
}

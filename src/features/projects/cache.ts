import type { QueryClient } from '@tanstack/react-query'
import type { Project } from './types'

export const PROJECTS_KEY = ['projects']

/**
 * Refleja un cambio en la lista ya cargada sin volver a pedirla. Si todavía no se carga (por ejemplo,
 * al abrir «Nuevo proyecto» desde un enlace), no inventa una lista incompleta: deja que se pida entera.
 */
function change(client: QueryClient, update: (projects: Project[]) => Project[]) {
  const projects = client.getQueryData<Project[]>(PROJECTS_KEY)
  if (projects) client.setQueryData(PROJECTS_KEY, update(projects))
  else void client.invalidateQueries({ queryKey: PROJECTS_KEY })
}

export function putProject(client: QueryClient, saved: Project) {
  change(client, (projects) =>
    projects.some((project) => project.id === saved.id)
      ? projects.map((project) => (project.id === saved.id ? saved : project))
      : [saved, ...projects],
  )
}

export function dropProject(client: QueryClient, id: string) {
  change(client, (projects) => projects.filter((project) => project.id !== id))
}

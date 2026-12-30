import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
// Al conectar las APIs, este es el único import que cambia: '@/services/projects'
import { projectsApi } from '@/mocks/projects'
import { dropProject, PROJECTS_KEY, putProject } from './cache'
import type { Project, ProjectInput, ReadingInput, Side } from './types'

export function useProjects() {
  return useQuery({ queryKey: PROJECTS_KEY, queryFn: projectsApi.list })
}

/** Un proyecto se lee de la lista ya cargada: abrirlo es inmediato. */
export function useProject(id: string) {
  return useQuery({
    queryKey: PROJECTS_KEY,
    queryFn: projectsApi.list,
    select: (projects) => projects.find((project) => project.id === id) ?? null,
  })
}

function useProjectMutation<Input>(mutationFn: (input: Input) => Promise<Project>) {
  const client = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: (saved) => putProject(client, saved),
  })
}

export const useCreateProject = () => useProjectMutation(projectsApi.create)

export const useUpdateProject = (id: string) =>
  useProjectMutation((input: ProjectInput) => projectsApi.update(id, input))

export const useSaveReading = (id: string) =>
  useProjectMutation((input: ReadingInput) => projectsApi.saveReading(id, input))

export const useRemoveReading = (id: string) => useProjectMutation((side: Side) => projectsApi.removeReading(id, side))

export const useSaveRelief = (id: string) => useProjectMutation((points: number[]) => projectsApi.saveRelief(id, points))

export const useRemoveRelief = (id: string) => useProjectMutation(() => projectsApi.removeRelief(id))

export function useDeleteProject() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: projectsApi.remove,
    onSuccess: (_, id) => dropProject(client, id),
  })
}

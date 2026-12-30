import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
// Al conectar las APIs, este es el único import que cambia: '@/services/projects'
import { projectsApi } from '@/mocks/projects'
import type { Project, ProjectInput, ReadingInput, Side } from './types'

const KEY = ['projects']

export function useProjects() {
  return useQuery({ queryKey: KEY, queryFn: projectsApi.list })
}

/** Un proyecto se lee de la lista ya cargada: abrirlo es inmediato. */
export function useProject(id: string) {
  return useQuery({
    queryKey: KEY,
    queryFn: projectsApi.list,
    select: (projects) => projects.find((project) => project.id === id) ?? null,
  })
}

function useProjectMutation<Input>(mutationFn: (input: Input) => Promise<Project>) {
  const client = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: (saved) => {
      client.setQueryData<Project[]>(KEY, (projects = []) =>
        projects.some((project) => project.id === saved.id)
          ? projects.map((project) => (project.id === saved.id ? saved : project))
          : [saved, ...projects],
      )
    },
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
    onSuccess: (_, id) => {
      client.setQueryData<Project[]>(KEY, (projects = []) => projects.filter((project) => project.id !== id))
    },
  })
}

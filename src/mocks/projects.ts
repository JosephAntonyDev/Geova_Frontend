import type { Project, ProjectInput, ReadingInput, Side } from '@/features/projects/types'
import { latency, newId, read, write } from './db'

function find(id: string) {
  const project = read().projects.find((candidate) => candidate.id === id)
  if (!project) throw new Error('Este proyecto ya no existe.')
  return project
}

function patch(id: string, change: (project: Project) => Partial<Project>) {
  const current = find(id)
  const updated = { ...current, ...change(current) }
  write({ projects: read().projects.map((project) => (project.id === id ? updated : project)) })
  return updated
}

/** Mismas firmas que tendrá el servicio real: ver src/services/README.md */
export const projectsApi = {
  async list() {
    await latency()
    return [...read().projects].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  },
  async create(input: ProjectInput) {
    await latency(650)
    const project: Project = {
      ...input,
      id: newId(),
      createdAt: new Date().toISOString(),
      readings: [],
      relief: null,
    }
    write({ projects: [project, ...read().projects] })
    return project
  },
  async update(id: string, input: ProjectInput) {
    await latency(550)
    return patch(id, () => input)
  },
  async remove(id: string) {
    await latency(550)
    find(id)
    write({ projects: read().projects.filter((project) => project.id !== id) })
  },
  /** Cada lado guarda una sola lectura: medirlo otra vez la reemplaza. */
  async saveReading(id: string, input: ReadingInput) {
    await latency(260)
    return patch(id, ({ readings }) => ({
      readings: [
        ...readings.filter((reading) => reading.side !== input.side),
        { ...input, id: newId(), takenAt: new Date().toISOString() },
      ],
    }))
  },
  async removeReading(id: string, side: Side) {
    await latency(260)
    return patch(id, ({ readings }) => ({ readings: readings.filter((reading) => reading.side !== side) }))
  },
  async saveRelief(id: string, points: number[]) {
    await latency()
    return patch(id, () => ({ relief: { points, takenAt: new Date().toISOString() } }))
  },
  async removeRelief(id: string) {
    await latency()
    return patch(id, () => ({ relief: null }))
  },
}

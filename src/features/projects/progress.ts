import { buildPlan, sideLabel, sidesOf, type Lengths, type Plan } from '@/components/site-plan/geometry'
import type { Project, Side } from './types'

export type ProjectStatus = 'pending' | 'progress' | 'done' | 'review'

export const STATUS_LABEL: Record<ProjectStatus, string> = {
  pending: 'Sin medir',
  progress: 'En proceso',
  done: 'Medido',
  review: 'Revisar lados',
}

export interface ProjectProgress {
  plan: Plan
  status: ProjectStatus
  missing: Side[]
}

export function lengthsOf(project: Pick<Project, 'readings'>): Lengths {
  return Object.fromEntries(project.readings.map((reading) => [reading.side, reading.distanceM]))
}

export function progressOf(project: Pick<Project, 'shape' | 'readings'>): ProjectProgress {
  const lengths = lengthsOf(project)
  const plan = buildPlan(project.shape, lengths)
  const status = plan.broken ? 'review' : plan.complete ? 'done' : plan.measured > 0 ? 'progress' : 'pending'
  return { plan, status, missing: sidesOf(project.shape).filter((side) => !lengths[side]) }
}

/** «Falta medir Sur y Oeste» */
export function missingText(project: Pick<Project, 'shape'>, missing: Side[]) {
  const names = missing.map((side) => sideLabel(side, project.shape))
  return `Falta medir ${new Intl.ListFormat('es').format(names)}`
}

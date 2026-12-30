import { useSearchParams } from 'react-router'
import { progressOf, STATUS_LABEL, type ProjectStatus } from './progress'
import { CATEGORIES, type Project } from './types'

export type SortKey = 'recientes' | 'antiguos' | 'nombre' | 'area'
export type ViewKey = 'croquis' | 'lista' | 'mapa'

const DEFAULTS = { q: '', estado: '', categoria: '', orden: 'recientes', vista: 'croquis' }
type FilterKey = keyof typeof DEFAULTS

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

const comparators: Record<SortKey, (a: Project, b: Project) => number> = {
  recientes: (a, b) => b.createdAt.localeCompare(a.createdAt),
  antiguos: (a, b) => a.createdAt.localeCompare(b.createdAt),
  nombre: (a, b) => a.name.localeCompare(b.name, 'es'),
  area: (a, b) => (progressOf(b).plan.area ?? 0) - (progressOf(a).plan.area ?? 0),
}

const VIEWS: readonly ViewKey[] = ['croquis', 'lista', 'mapa']

/** La URL la puede escribir cualquiera: lo que no exista se ignora. */
function oneOf<T extends string, F extends string>(value: string, options: readonly T[], fallback: F) {
  return options.find((option) => option === value) ?? fallback
}

/** Los filtros viven en la URL: se pueden compartir y sobreviven al botón «atrás». */
export function useProjectFilters() {
  const [params, setParams] = useSearchParams()
  const get = (key: FilterKey) => params.get(key) ?? DEFAULTS[key]

  const filters = {
    q: get('q'),
    status: oneOf(get('estado'), Object.keys(STATUS_LABEL) as ProjectStatus[], ''),
    category: oneOf(get('categoria'), CATEGORIES, ''),
    sort: oneOf(get('orden'), Object.keys(comparators) as SortKey[], 'recientes'),
    view: oneOf(get('vista'), VIEWS, 'croquis'),
  }

  function set(key: FilterKey, value: string) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value === DEFAULTS[key]) next.delete(key)
        else next.set(key, value)
        return next
      },
      { replace: true, preventScrollReset: true },
    )
  }

  function apply(projects: Project[]) {
    const query = normalize(filters.q.trim())
    return projects
      .filter(
        (project) =>
          (!query || normalize(`${project.name} ${project.category} ${project.description}`).includes(query)) &&
          (!filters.category || project.category === filters.category) &&
          (!filters.status || progressOf(project).status === filters.status),
      )
      .sort(comparators[filters.sort])
  }

  return {
    filters,
    set,
    apply,
    active: !!(filters.q || filters.status || filters.category),
    clear: () => setParams(filters.view === DEFAULTS.vista ? {} : { vista: filters.view }, { replace: true }),
  }
}

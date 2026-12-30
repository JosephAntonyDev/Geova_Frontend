import { seedAccounts, seedProjects } from './seed'
import type { Account } from './seed'
import type { Project } from '@/features/projects/types'

/**
 * Base de datos de mentira: vive en localStorage para que la maqueta conserve lo que
 * se crea o se mide entre recargas. Se elimina junto con esta carpeta al conectar las APIs.
 */
interface Database {
  accounts: Account[]
  projects: Project[]
  /** Los proyectos de ejemplo ya recibieron su foto. */
  samplePhotos?: true
}

const KEY = 'geova:mock-db:v1'

function load(): Database {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved) return addSamplePhotos(JSON.parse(saved) as Database)
  } catch {
    // Datos corruptos: se vuelve a la semilla.
  }
  return { accounts: seedAccounts(), projects: seedProjects(), samplePhotos: true }
}

/**
 * Los ejemplos guardados antes de tener foto la reciben una sola vez. Lo que la persona creó o
 * cambió queda igual.
 */
function addSamplePhotos(db: Database): Database {
  if (db.samplePhotos) return db
  const photos = new Map(seedProjects().map(({ id, photo }) => [id, photo]))
  return {
    ...db,
    samplePhotos: true,
    projects: db.projects.map((project) => ({ ...project, photo: project.photo ?? photos.get(project.id) ?? null })),
  }
}

let db = load()

export const read = () => db

export function write(next: Partial<Database>) {
  const updated = { ...db, ...next }
  try {
    localStorage.setItem(KEY, JSON.stringify(updated))
  } catch {
    throw new Error('No hay espacio en el navegador para guardar. Prueba con una foto más ligera.')
  }
  db = updated
}

/** Simula la latencia de red para que los estados de carga se vean y se prueben. */
export const latency = (ms = 420) => new Promise<void>((resolve) => setTimeout(resolve, ms))

export const newId = () => crypto.randomUUID().slice(0, 8)

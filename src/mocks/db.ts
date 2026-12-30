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
}

const KEY = 'geova:mock-db:v1'

function load(): Database {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved) return JSON.parse(saved) as Database
  } catch {
    // Datos corruptos: se vuelve a la semilla.
  }
  return { accounts: seedAccounts(), projects: seedProjects() }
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

export function resetDatabase() {
  localStorage.removeItem(KEY)
  db = load()
}

/** Simula la latencia de red para que los estados de carga se vean y se prueben. */
export const latency = (ms = 420) => new Promise<void>((resolve) => setTimeout(resolve, ms))

export const newId = () => crypto.randomUUID().slice(0, 8)

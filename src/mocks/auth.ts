import type { Credentials, ProfileInput, RegisterInput, User } from '@/features/auth/types'
import { latency, newId, read, write } from './db'
import { DEMO_ID, seedAccounts, type Account } from './seed'

const sameEmail = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

function toUser({ id, username, firstName, lastName, email }: Account): User {
  return { id, username, firstName, lastName, email }
}

function patch(id: string, change: Partial<Account>) {
  const { accounts } = read()
  const account = accounts.find((candidate) => candidate.id === id)
  if (!account) throw new Error('Tu cuenta ya no existe. Inicia sesión de nuevo.')
  const updated = { ...account, ...change }
  write({ accounts: accounts.map((candidate) => (candidate.id === id ? updated : candidate)) })
  return toUser(updated)
}

/**
 * Solo de la maqueta: entra por id y no por contraseña, para que el botón siga sirviendo
 * aunque se cambien los datos de la cuenta demo o se elimine.
 */
export async function enterDemo() {
  await latency(600)
  const { accounts } = read()
  const demo = accounts.find((account) => account.id === DEMO_ID)
  if (demo) return toUser(demo)
  const seeds = seedAccounts().filter((seed) => !accounts.some((account) => sameEmail(account.email, seed.email)))
  write({ accounts: [...accounts, ...seeds] })
  return toUser(seedAccounts()[0]!)
}

/** Mismas firmas que tendrá el servicio real: ver src/services/README.md */
export const authApi = {
  async login({ email, password }: Credentials) {
    await latency(600)
    const account = read().accounts.find((candidate) => sameEmail(candidate.email, email))
    if (!account || account.password !== password) throw new Error('El correo o la contraseña no coinciden.')
    return toUser(account)
  },
  async register(input: RegisterInput) {
    await latency(700)
    const { accounts } = read()
    if (accounts.some((account) => sameEmail(account.email, input.email))) {
      throw new Error('Ese correo ya tiene una cuenta. Inicia sesión.')
    }
    const account: Account = { ...input, id: newId() }
    write({ accounts: [...accounts, account] })
    return toUser(account)
  },
  async updateProfile(id: string, input: ProfileInput) {
    await latency()
    if (read().accounts.some((account) => account.id !== id && sameEmail(account.email, input.email))) {
      throw new Error('Ese correo ya lo usa otra cuenta.')
    }
    return patch(id, input)
  },
  async changePassword(id: string, password: string) {
    await latency()
    patch(id, { password })
  },
  async deleteAccount(id: string) {
    await latency(600)
    write({ accounts: read().accounts.filter((account) => account.id !== id) })
  },
}

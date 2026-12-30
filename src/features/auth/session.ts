import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { User } from './types'

interface SessionState {
  user: User | null
  signIn: (user: User) => void
  signOut: () => void
}

export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      user: null,
      signIn: (user) => set({ user }),
      signOut: () => set({ user: null }),
    }),
    { name: 'geova:session' },
  ),
)

/** Para pantallas detrás de <RequireAuth />, donde siempre hay usuario. */
export function useCurrentUser() {
  const user = useSession((state) => state.user)
  if (!user) throw new Error('useCurrentUser se usó fuera de una ruta protegida')
  return user
}

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useMediaQuery } from '@/lib/useMediaQuery'

export type Theme = 'system' | 'light' | 'dark'

interface PreferencesState {
  theme: Theme
  sidebarCollapsed: boolean
  /** La guía de medición se abre sola la primera vez. */
  measureGuideSeen: boolean
  setTheme: (theme: Theme) => void
  toggleSidebar: () => void
  markMeasureGuideSeen: () => void
}

export const usePreferences = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: 'system',
      sidebarCollapsed: false,
      measureGuideSeen: false,
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      markMeasureGuideSeen: () => set({ measureGuideSeen: true }),
    }),
    // El script de index.html lee esta misma clave antes del primer pintado.
    { name: 'geova:preferences' },
  ),
)

/** El tema que se está viendo, ya resuelto si la preferencia es seguir al sistema. */
export function useIsDark() {
  const theme = usePreferences((state) => state.theme)
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')
  return theme === 'system' ? systemDark : theme === 'dark'
}

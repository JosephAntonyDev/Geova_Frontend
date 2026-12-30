import { useEffect } from 'react'
import { usePreferences } from '@/features/profile/preferences'
import { useMediaQuery } from '@/lib/useMediaQuery'

export function useThemeSync() {
  const theme = usePreferences((state) => state.theme)
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)')
  const resolved = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme

  useEffect(() => {
    document.documentElement.dataset.theme = resolved
  }, [resolved])
}

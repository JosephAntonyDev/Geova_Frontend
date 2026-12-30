import { useEffect } from 'react'
import { useIsDark } from '@/features/profile/preferences'

export function useThemeSync() {
  const dark = useIsDark()

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])
}

import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

const merge = extendTailwindMerge({
  extend: { theme: { radius: ['control', 'card'], shadow: ['float'] } },
})

export function cn(...inputs: ClassValue[]) {
  return merge(clsx(inputs))
}

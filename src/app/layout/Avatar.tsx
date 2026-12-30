import type { User } from '@/features/auth/types'
import { cn } from '@/lib/cn'

export function Avatar({ user, className }: { user: User; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'shape-octagon grid size-9 shrink-0 place-items-center bg-brand text-sm font-bold text-on-brand',
        className,
      )}
    >
      {`${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`.toUpperCase()}
    </span>
  )
}

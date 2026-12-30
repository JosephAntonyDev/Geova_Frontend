import { cn } from '@/lib/cn'
import { useDevice } from './device'

export function DeviceDot({ className }: { className?: string }) {
  const status = useDevice((state) => state.status)
  return (
    <span
      aria-hidden
      className={cn(
        'size-2.5 shrink-0 rounded-full bg-current',
        { connected: 'text-[#55cb93]', connecting: 'animate-pulse-dot text-brand', disconnected: 'text-[#ff8585]' }[status],
        className,
      )}
    />
  )
}

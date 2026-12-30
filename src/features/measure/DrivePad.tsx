import { ArrowDown, ArrowUp, RotateCcw, RotateCw, type LucideIcon } from 'lucide-react'
import { IconButton } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import type { Move, SiteInput } from '@/simulator/input'

const BUTTONS: { move: Move; label: string; icon: LucideIcon; place: string }[] = [
  { move: 'forward', label: 'Avanzar', icon: ArrowUp, place: 'col-start-2' },
  { move: 'turnLeft', label: 'Girar a la izquierda', icon: RotateCcw, place: 'col-start-1 row-start-2' },
  { move: 'back', label: 'Retroceder', icon: ArrowDown, place: 'col-start-2 row-start-2' },
  { move: 'turnRight', label: 'Girar a la derecha', icon: RotateCw, place: 'col-start-3 row-start-2' },
]

/** Lo que avanza un toque con teclado o lector de pantalla, que no puede dejar oprimido. */
const NUDGE_MS = 220

/** Las flechas del teclado, para quien usa la pantalla táctil. Se dejan oprimidas para moverse. */
export function DrivePad({ input, className }: { input: SiteInput; className?: string }) {
  return (
    <div role="group" aria-label="Mover el equipo" className={cn('grid grid-cols-3 gap-1', className)}>
      {BUTTONS.map(({ move, label, icon, place }) => {
        const source = `pad-${move}`
        const release = () => input.release(source)
        return (
          <IconButton
            key={move}
            icon={icon}
            label={label}
            className={cn('touch-none bg-surface/95 text-ink shadow-float hover:bg-surface active:bg-brand active:text-on-brand', place)}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId)
              input.press(source, move)
            }}
            onPointerUp={release}
            onPointerCancel={release}
            onLostPointerCapture={release}
            onContextMenu={(event) => event.preventDefault()}
            onClick={(event) => {
              if (event.detail) return
              input.press(source, move)
              setTimeout(release, NUDGE_MS)
            }}
          />
        )
      })}
    </div>
  )
}

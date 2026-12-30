import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { MeasureSteps } from './MeasureSteps'

/** Se abre sola la primera vez que alguien mide, y después desde «Cómo se mide». */
export function HowToDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title="Cómo se mide un terreno"
      description="Se mide un lindero a la vez, de una esquina a la siguiente. El croquis se completa solo."
      footer={
        <Button variant="primary" onClick={onClose}>
          Empezar a medir
        </Button>
      }
    >
      <MeasureSteps />
      <section className="mt-5 rounded-control bg-surface-2 p-4">
        <h3 className="font-semibold">Muévete por el terreno</h3>
        <p className="mt-1 text-sm text-ink-2">
          El equipo se coloca solo al elegir un lindero. Si quieres practicar, también puedes llevarlo tú:
        </p>
        <dl className="mt-3 grid gap-x-6 gap-y-2.5 text-sm sm:grid-cols-2">
          <Control
            keys={
              <>
                <Key icon={ArrowUp} />
                <Key icon={ArrowDown} />
              </>
            }
          >
            Avanzar y retroceder
          </Control>
          <Control
            keys={
              <>
                <Key icon={ArrowLeft} />
                <Key icon={ArrowRight} />
              </>
            }
          >
            Girar el equipo
          </Control>
          <Control keys={<Key>Arrastrar</Key>}>Mirar alrededor</Control>
          <Control keys={<Key>Rueda o pellizco</Key>}>Acercar y alejar</Control>
        </dl>
      </section>
    </Dialog>
  )
}

function Control({ keys, children }: { keys: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <dt className="flex min-w-32 gap-1">{keys}</dt>
      <dd className="text-ink-2">{children}</dd>
    </div>
  )
}

function Key({ icon: Icon, children }: { icon?: typeof ArrowUp; children?: ReactNode }) {
  return (
    <kbd className="inline-grid h-8 min-w-8 place-items-center rounded-md border border-b-2 border-line-strong/60 bg-surface px-2 font-sans text-sm font-semibold">
      {Icon ? <Icon aria-hidden className="size-4" /> : children}
    </kbd>
  )
}

import { LoaderCircle, Mountain, Pause, ScanEye } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { SitePlanThumb } from '@/components/site-plan/SitePlan'
import type { Plan } from '@/components/site-plan/geometry'
import { StatusIcon } from '@/components/ui/Alert'
import { Button, IconButton } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Segmented'
import type { Project } from '@/features/projects/types'
import { useIsDark } from '@/features/profile/preferences'
import { format } from '@/lib/format'
import type { SiteInput } from '@/simulator/input'
import { SiteCanvas, type Vantage } from '@/simulator/SiteCanvas'
import type { Hint, SiteSim } from '@/simulator/SiteSim'
import { BubbleLevel } from './BubbleLevel'
import { DrivePad } from './DrivePad'
import type { Guidance } from './guidance'
import type { SensorFrame } from './useSensorFeed'

const VANTAGES = [
  { value: 'site', label: 'Terreno', icon: Mountain },
  { value: 'lens', label: 'Cámara', icon: ScanEye },
] as const

interface ViewfinderProps {
  project: Project
  plan: Plan
  sim: SiteSim
  input: SiteInput
  hint: Hint
  guidance: Guidance | null
  onGuidance: (action: NonNullable<Guidance['action']>) => void
  /** Lindero en curso, según el orden de `sidesOf`; −1 si ya no hay. */
  edge: number
  frame: SensorFrame | undefined
  /** Cambia con cada captura para disparar el destello del obturador. */
  shutterKey: number
  /** Resultado de la última captura. */
  notice?: ReactNode
  onPause: () => void
}

/**
 * Dónde está el equipo y a qué apunta. Hoy es un terreno simulado; con la cámara real, la vista
 * «Cámara» se sustituye por <img src={streamUrl} className="size-full object-cover" />.
 */
export function Viewfinder({ project, plan, sim, input, hint, guidance, onGuidance, edge, frame, shutterKey, notice, onPause }: ViewfinderProps) {
  const [vantage, setVantage] = useState<Vantage>('site')
  const dark = useIsDark()
  const distance = frame?.distanceM ? format.decimal(frame.distanceM) : '– –'
  const ready = hint === 'ready'

  return (
    <>
      <SiteCanvas
        sim={sim}
        input={input}
        name={project.name}
        category={project.category}
        vantage={vantage}
        dark={dark}
        edge={edge}
        reading={{ value: distance, label: ready ? 'metros' : 'buscando…' }}
        labels={{
          station: hint === 'walk' && <Tag tone="brand">Coloca aquí el equipo</Tag>,
          target: edge >= 0 && hint !== 'busy' && (
            <Tag tone={ready ? 'reading' : 'brand'}>{ready ? `${distance} m` : 'Apunta aquí'}</Tag>
          ),
        }}
        fallback={(state) => (
          <p role="status" className="flex max-w-xs flex-col items-center gap-3 p-6 text-center font-semibold text-ink-2">
            {state === 'loading' ? (
              <>
                <LoaderCircle aria-hidden className="size-7 animate-spin text-brand-text" />
                Preparando el terreno…
              </>
            ) : (
              'Este navegador no puede mostrar el terreno en 3D. Puedes medir igual con los controles.'
            )}
          </p>
        )}
        className="absolute inset-0"
      />
      {vantage === 'lens' && <Reticle ready={ready} />}
      {shutterKey > 0 && (
        <div key={shutterKey} aria-hidden className="pointer-events-none absolute inset-0 animate-shutter bg-white" />
      )}

      <div className="absolute top-3 left-3 flex gap-1.5">
        <Segmented label="Vista" options={VANTAGES} value={vantage} onChange={setVantage} className="shadow-float" />
        <IconButton icon={Pause} label="Pausar cámara" onClick={onPause} className="bg-surface/95 text-ink shadow-float hover:bg-surface" />
      </div>
      <SitePlanThumb
        plan={plan}
        shape={project.shape}
        className="absolute top-3 right-3 w-24 rounded-control border border-line bg-surface/95 bg-none max-[24rem]:hidden lg:hidden"
      />

      <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-col items-center gap-2 *:pointer-events-auto">
        {notice}
        {guidance && <GuideBar {...guidance} onAction={onGuidance} />}
        <div className="pointer-events-none flex w-full items-end gap-3 *:pointer-events-auto">
          <DrivePad input={input} className="shrink-0" />
          <BubbleLevel degrees={frame?.inclinationDeg ?? 0} className="min-w-0 flex-1 sm:mx-auto sm:max-w-md" />
          <span className="w-35 shrink-0 max-xl:hidden" />
        </div>
      </div>
    </>
  )
}

function GuideBar({ tone, text, action, onAction }: Guidance & { onAction: ViewfinderProps['onGuidance'] }) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className="flex min-h-11 max-w-full items-center gap-2.5 rounded-control bg-surface/95 py-1 pr-1 pl-2.5 text-sm font-semibold shadow-float"
    >
      <StatusIcon tone={tone} size="sm" />
      <span className="py-1 pr-2">{text}</span>
      {action && (
        <Button variant="primary" size="sm" onClick={() => onAction(action)}>
          {action === 'dual' ? 'Usar Dual' : 'Colocar'}
        </Button>
      )}
    </div>
  )
}

/** Rótulo con punta hacia abajo, anclado a un punto del terreno. */
function Tag({ tone, children }: { tone: 'brand' | 'reading'; children: ReactNode }) {
  return (
    <span
      className={
        'absolute bottom-2 left-0 -translate-x-1/2 rounded-md px-2.5 py-1 text-sm font-semibold whitespace-nowrap tabular-nums shadow-float ' +
        'after:absolute after:top-full after:left-1/2 after:-translate-x-1/2 after:border-x-[6px] after:border-t-[7px] after:border-x-transparent ' +
        (tone === 'brand' ? 'bg-brand text-on-brand after:border-t-brand' : 'bg-navy text-on-navy after:border-t-navy')
      }
    >
      {children}
    </span>
  )
}

function Reticle({ ready }: { ready: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="-100 -100 200 200"
      className="pointer-events-none absolute top-1/2 left-1/2 size-36 -translate-1/2 sm:size-44"
      fill="none"
      strokeLinecap="round"
    >
      {[
        { stroke: 'var(--navy)', strokeOpacity: 0.4, strokeWidth: 8 },
        { stroke: ready ? 'var(--brand)' : '#ffffff', strokeWidth: 3.5 },
      ].map((style, index) => (
        <g key={index} {...style}>
          <circle r="58" />
          {[0, 90, 180, 270].map((angle) => (
            <line key={angle} x1="42" x2="90" transform={`rotate(${angle})`} />
          ))}
        </g>
      ))}
    </svg>
  )
}

import { ChevronRight, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { sideLabel, sidesOf } from '@/components/site-plan/geometry'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { Dialog } from '@/components/ui/Dialog'
import { Meter } from '@/components/ui/Meter'
import { cameraPercent, rateSignal, type Tone } from '@/features/measure/rules'
import { cn } from '@/lib/cn'
import { format } from '@/lib/format'
import { errorMessage, notify } from '@/lib/notify'
import { useRemoveReading, useSaveReading } from './queries'
import type { Project, Reading } from './types'

const toneText: Record<Tone, string> = { ok: 'text-ok', warn: 'text-brand-text', bad: 'text-danger' }

export function SignalRating({ value }: { value: number }) {
  const { label, tone } = rateSignal(value)
  return <span className={cn('font-semibold', toneText[tone])}>{label}</span>
}

/** Una fila por lindero, en el orden del croquis. */
export function ReadingsCard({ project }: { project: Project }) {
  const [selected, setSelected] = useState<Reading | null>(null)
  const readings = sidesOf(project.shape)
    .map((side) => project.readings.find((reading) => reading.side === side))
    .filter((reading): reading is Reading => !!reading)

  return (
    <Card>
      <CardHeader title="Lecturas" note="Toca una para ver el detalle de sus sensores." />
      <div role="table" aria-label="Lecturas por lindero" className="border-t border-line">
        <div
          role="row"
          className="hidden grid-cols-[1.2fr_1fr_1fr_1fr_1.4fr_2rem] gap-3 border-b border-line px-5 py-2.5 text-sm text-ink-3 sm:grid"
        >
          {['Lindero', 'Distancia', 'Señal', 'Inclinación', 'Tomada'].map((heading) => (
            <span role="columnheader" key={heading}>
              {heading}
            </span>
          ))}
        </div>
        {readings.map((reading) => (
          <div
            role="row"
            key={reading.id}
            className="relative grid grid-cols-[1fr_auto_1.5rem] items-center gap-x-3 gap-y-0.5 border-b border-line px-4 py-3 transition-colors last:border-0 hover:bg-surface-2 sm:grid-cols-[1.2fr_1fr_1fr_1fr_1.4fr_2rem] sm:px-5"
          >
            <span role="cell">
              <button
                type="button"
                onClick={() => setSelected(reading)}
                className="text-left font-semibold outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-data-2"
              >
                {sideLabel(reading.side, project.shape)}
              </button>
              {reading.mode === 'dual' && <span className="ml-2 text-sm text-ink-3">dual</span>}
            </span>
            <span role="cell" className="type-reading text-xl tabular-nums max-sm:text-right">
              {format.meters(reading.distanceM)}
            </span>
            <span role="cell" className="text-sm max-sm:col-start-1 max-sm:row-start-2">
              <span className="text-ink-3 sm:hidden">Señal </span>
              <SignalRating value={reading.signal} />
            </span>
            <span role="cell" className="text-sm tabular-nums max-sm:hidden">
              {format.degrees(reading.inclinationDeg)}
            </span>
            <span role="cell" className="text-sm text-ink-3 max-sm:text-right">
              {format.dateTime(reading.takenAt)}
            </span>
            <ChevronRight
              aria-hidden
              className="size-5 text-ink-3 max-sm:col-start-3 max-sm:row-span-2 max-sm:row-start-1"
            />
          </div>
        ))}
      </div>
      <ReadingDialog project={project} reading={selected} onClose={() => setSelected(null)} />
    </Card>
  )
}

function ReadingDialog({
  project,
  reading,
  onClose,
}: {
  project: Project
  reading: Reading | null
  onClose: () => void
}) {
  const remove = useRemoveReading(project.id)
  const restore = useSaveReading(project.id)
  const label = reading ? sideLabel(reading.side, project.shape) : ''

  function discard(target: Reading) {
    remove.mutate(target.side, {
      onSuccess: () => {
        onClose()
        notify.success(`Lectura de ${label} borrada`, {
          action: { label: 'Deshacer', onClick: () => restore.mutate(target) },
        })
      },
      onError: (error) => notify.error('No se borró la lectura', { description: errorMessage(error) }),
    })
  }

  return (
    <Dialog
      open={!!reading}
      onClose={onClose}
      title={`Lectura de ${label}`}
      description={reading && format.dateTime(reading.takenAt)}
      footer={
        reading && (
          <Button variant="danger-ghost" icon={Trash2} loading={remove.isPending} onClick={() => discard(reading)}>
            Borrar lectura
          </Button>
        )
      }
    >
      {reading && (
        <>
          <p className="type-reading text-5xl">{format.meters(reading.distanceM)}</p>
          {reading.parts && (
            <p className="mt-1.5 text-ink-2">
              Medición dual: {format.meters(reading.parts[0])} + {format.meters(reading.parts[1])}
            </p>
          )}
          <dl className="mt-5 grid grid-cols-2 gap-x-5 gap-y-3 border-t border-line pt-4">
            {[
              ['Señal del LiDAR', <SignalRating key="signal" value={reading.signal} />],
              ['Temperatura', format.celsius(reading.temperatureC)],
              ['Inclinación', format.degrees(reading.inclinationDeg)],
              ['Apertura', format.degrees(reading.apertureDeg)],
              ['Resolución', reading.camera.resolution],
              ['Láser visible', reading.camera.laserDetected ? 'Sí' : 'No'],
            ].map(([term, value]) => (
              <div key={term as string}>
                <dt className="text-sm text-ink-3">{term}</dt>
                <dd className="font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <h3 className="type-title mt-6 mb-3">Cámara</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <CameraMeters reading={reading} />
          </div>
        </>
      )}
    </Dialog>
  )
}

function CameraMeters({ reading: { camera } }: { reading: Reading }) {
  return [
    ['Calidad de imagen', cameraPercent.quality(camera.quality)] as const,
    ['Nitidez', cameraPercent.sharpness(camera.sharpness)] as const,
    ['Luminosidad', cameraPercent.luminosity(camera.luminosity)] as const,
    ['Confiabilidad', cameraPercent.reliability(camera.reliability)] as const,
  ].map(([label, value]) => <Meter key={label} label={label} value={value} display={format.percent(value)} />)
}

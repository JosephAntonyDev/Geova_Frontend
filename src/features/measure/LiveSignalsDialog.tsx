import { LineChart } from '@/components/charts/LineChart'
import { Dialog } from '@/components/ui/Dialog'
import { Meter } from '@/components/ui/Meter'
import { format } from '@/lib/format'
import { cameraPercent, MAX_INCLINATION } from './rules'
import type { SensorFrame } from './useSensorFeed'

interface LiveSignalsDialogProps {
  open: boolean
  onClose: () => void
  frames: SensorFrame[]
}

const charts: {
  title: string
  pick: (frame: SensorFrame) => number
  format: (value: number) => string
  /** Holgura mínima del eje alrededor del valor actual. */
  spread?: number
  domain?: [number, number]
  references?: { value: number; label: string }[]
}[] = [
  { title: 'Distancia', pick: (frame) => frame.distanceM, format: format.meters, spread: 0.1 },
  { title: 'Fuerza de señal', pick: (frame) => frame.signal, format: format.integer, domain: [0, 14_000] },
  {
    title: 'Inclinación',
    pick: (frame) => frame.inclinationDeg,
    format: format.degrees,
    domain: [-20, 20],
    references: [
      { value: MAX_INCLINATION, label: `Límite ${MAX_INCLINATION}°` },
      { value: -MAX_INCLINATION, label: `Límite −${MAX_INCLINATION}°` },
    ],
  },
  { title: 'Apertura', pick: (frame) => frame.apertureDeg, format: format.degrees, spread: 4 },
  { title: 'Temperatura', pick: (frame) => frame.temperatureC, format: format.celsius, spread: 2 },
]

/** Para quien quiere ver los números crudos; la pantalla principal muestra solo lo necesario. */
export function LiveSignalsDialog({ open, onClose, frames }: LiveSignalsDialogProps) {
  const latest = frames.at(-1)
  return (
    <Dialog open={open} onClose={onClose} title="Señales en vivo" description="Últimos 12 segundos de cada sensor." size="lg">
      {latest ? (
        <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
          {charts.map((chart) => {
            const current = chart.pick(latest)
            return (
              <section key={chart.title}>
                <header className="flex items-baseline justify-between gap-3">
                  <h3 className="text-sm font-semibold text-ink-2">{chart.title}</h3>
                  <span className="type-reading text-xl tabular-nums">{chart.format(current)}</span>
                </header>
                <LineChart
                  label={chart.title}
                  data={frames.map((frame) => ({
                    value: chart.pick(frame),
                    label: `hace ${((latest.at - frame.at) / 1000).toFixed(1)} s`,
                  }))}
                  format={chart.format}
                  domain={chart.domain ?? [current - chart.spread!, current + chart.spread!]}
                  references={chart.references}
                  xLabels={['hace 12 s', 'ahora']}
                  className="mt-1 h-36"
                />
              </section>
            )
          })}
          <section className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-ink-2">Cámara</h3>
            <Meter label="Calidad" value={cameraPercent.quality(latest.camera.quality)} display={format.percent(cameraPercent.quality(latest.camera.quality))} />
            <Meter label="Nitidez" value={cameraPercent.sharpness(latest.camera.sharpness)} display={format.percent(cameraPercent.sharpness(latest.camera.sharpness))} />
            <Meter label="Luminosidad" value={cameraPercent.luminosity(latest.camera.luminosity)} display={format.percent(cameraPercent.luminosity(latest.camera.luminosity))} />
            <Meter label="Confiabilidad" value={latest.camera.reliability} display={format.percent(latest.camera.reliability)} />
          </section>
        </div>
      ) : (
        <p className="text-ink-2">Conecta el equipo y activa la cámara para ver sus señales.</p>
      )}
    </Dialog>
  )
}

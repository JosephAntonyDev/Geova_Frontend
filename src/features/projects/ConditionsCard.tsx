import { useState } from 'react'
import { ColumnChart } from '@/components/charts/ColumnChart'
import { sideLabel, sidesOf } from '@/components/site-plan/geometry'
import { Card, CardHeader } from '@/components/ui/Card'
import { Segmented } from '@/components/ui/Segmented'
import { cameraPercent } from '@/features/measure/rules'
import { format } from '@/lib/format'
import type { Project, Reading } from './types'

interface Metric {
  label: string
  value: (reading: Reading) => number
  display: (value: number) => string
}

const metrics: Record<'sensors' | 'camera', Metric[]> = {
  sensors: [
    { label: 'Fuerza de señal', value: (reading) => reading.signal, display: format.integer },
    { label: 'Temperatura (°C)', value: (reading) => reading.temperatureC, display: (value) => value.toFixed(1) },
    // Aquí importa cuánto se apartó del nivel, no hacia qué lado.
    { label: 'Desvío del nivel (°)', value: (reading) => Math.abs(reading.inclinationDeg), display: (value) => value.toFixed(1) },
    { label: 'Apertura (°)', value: (reading) => reading.apertureDeg, display: (value) => value.toFixed(1) },
  ],
  camera: [
    { label: 'Calidad (%)', value: ({ camera }) => cameraPercent.quality(camera.quality), display: format.integer },
    { label: 'Nitidez (%)', value: ({ camera }) => cameraPercent.sharpness(camera.sharpness), display: format.integer },
    {
      label: 'Luminosidad (%)',
      value: ({ camera }) => cameraPercent.luminosity(camera.luminosity),
      display: format.integer,
    },
    {
      label: 'Confiabilidad (%)',
      value: ({ camera }) => cameraPercent.reliability(camera.reliability),
      display: format.integer,
    },
  ],
}

const GROUPS = [
  { value: 'sensors', label: 'Sensores' },
  { value: 'camera', label: 'Cámara' },
] as const

/** Compara los linderos entre sí: una métrica por panel, cada una con su propia escala. */
export function ConditionsCard({ project }: { project: Project }) {
  const [group, setGroup] = useState<keyof typeof metrics>('sensors')
  const readings = sidesOf(project.shape).flatMap(
    (side) => project.readings.find((reading) => reading.side === side) ?? [],
  )
  return (
    <Card>
      <CardHeader
        title="Condiciones de captura"
        note="Si un lindero se ve muy distinto a los demás, conviene medirlo otra vez."
        action={<Segmented label="Grupo de métricas" options={GROUPS} value={group} onChange={setGroup} />}
      />
      <div className="grid gap-x-8 gap-y-6 px-4 pt-2 pb-5 sm:grid-cols-2 sm:px-5 wide:grid-cols-4">
        {metrics[group].map((metric) => (
          <div key={metric.label}>
            <h3 className="mb-2 text-sm font-semibold text-ink-2">{metric.label}</h3>
            <ColumnChart
              label={metric.label}
              columns={readings.map((reading) => {
                const value = metric.value(reading)
                return { label: sideLabel(reading.side, project.shape), value, display: metric.display(value) }
              })}
            />
          </div>
        ))}
      </div>
    </Card>
  )
}

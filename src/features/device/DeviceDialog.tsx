import { Camera, Gauge, Radar, Waves } from 'lucide-react'
import { StatusIcon } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { SENSORS } from '@/features/measure/rules'
import { cn } from '@/lib/cn'
import { DEVICE_LABEL, useDevice } from './device'

const icons = { tfluna: Radar, imx477: Camera, mpu6050: Gauge, hcsr04: Waves }

export function DeviceDialog() {
  const { status, connect, disconnect, dialogOpen, setDialogOpen } = useDevice()
  const connected = status === 'connected'
  return (
    <Dialog
      open={dialogOpen}
      onClose={() => setDialogOpen(false)}
      title={DEVICE_LABEL[status]}
      description={
        connected
          ? 'Los cuatro sensores responden. Puedes medir.'
          : 'Enciende el equipo y conéctate a su misma red para medir. Tus proyectos siguen disponibles.'
      }
      lead={<StatusIcon tone={connected ? 'ok' : 'warn'} />}
      footer={
        connected ? (
          <Button onClick={disconnect}>Desconectar</Button>
        ) : (
          <Button variant="primary" onClick={connect} loading={status === 'connecting'}>
            Conectar equipo
          </Button>
        )
      }
    >
      <ul className="divide-y divide-line">
        {SENSORS.map((sensor) => {
          const Icon = icons[sensor.id]
          return (
            <li key={sensor.id} className="flex items-center gap-3 py-3">
              <Icon aria-hidden className={cn('size-5 shrink-0', connected ? 'text-brand-text' : 'text-ink-3')} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">
                  {sensor.name} <span className="font-normal text-ink-3">{sensor.model}</span>
                </p>
                <p className="text-sm text-ink-2">{sensor.role}</p>
              </div>
              <span className="text-right text-sm text-ink-3">{connected ? sensor.range : 'Sin señal'}</span>
            </li>
          )
        })}
      </ul>
      <p className="mt-2 text-sm text-ink-3">El equipo es simulado en esta maqueta. Desconéctalo para ver ese estado.</p>
    </Dialog>
  )
}

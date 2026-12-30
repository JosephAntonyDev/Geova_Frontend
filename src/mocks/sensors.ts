import type { CameraMetrics } from '@/features/projects/types'

/** Un cuadro de datos del equipo. El WebSocket real deberá entregar esta misma forma. */
export interface SensorFrame {
  at: number
  distanceM: number
  signal: number
  temperatureC: number
  inclinationDeg: number
  apertureDeg: number
  camera: CameraMetrics
}

const wave = (t: number, period: number, phase = 0) => Math.sin((t / period) * Math.PI * 2 + phase)
const noise = (amount: number) => (Math.random() - 0.5) * 2 * amount

/** Lo que el terreno simulado le entrega a los sensores. */
export interface Sample {
  /** 0 cuando nada queda dentro del alcance del láser. */
  distanceM: number
  inclinationDeg: number
  /** El láser está sobre el jalón. */
  onTarget: boolean
}

function signalOf({ distanceM, onTarget }: Sample, t: number) {
  if (!distanceM) return 140 + noise(60)
  // El blanco refleja mucho mejor que un muro o la tierra
  const strength = onTarget ? 11_800 : 5_200
  return strength * (1 - distanceM / 26) + 900 * wave(t, 11) + noise(280)
}

/** Simula el flujo en vivo de TF-Luna, MPU6050 e IMX477 a 5 cuadros por segundo. */
export function subscribeToSensors(read: () => Sample, onFrame: (frame: SensorFrame) => void) {
  const start = performance.now()
  const emit = () => {
    const t = (performance.now() - start) / 1000
    const sample = read()
    onFrame({
      at: Date.now(),
      distanceM: sample.distanceM && Math.max(0.2, sample.distanceM + 0.006 * wave(t, 5) + noise(0.006)),
      signal: Math.round(signalOf(sample, t)),
      temperatureC: 28.2 + 0.5 * wave(t, 30) + noise(0.06),
      inclinationDeg: sample.inclinationDeg,
      apertureDeg: 22.5 + 1.8 * wave(t, 13) + noise(0.15),
      camera: {
        resolution: '1920 × 1080',
        quality: 0.92 + 0.05 * wave(t, 8),
        sharpness: 405 + 38 * wave(t, 6) + noise(6),
        luminosity: 172 + 14 * wave(t, 17) + noise(2),
        reliability: 93 + 4 * wave(t, 10),
        laserDetected: sample.onTarget,
      },
    })
  }
  emit()
  const timer = setInterval(emit, 200)
  return () => clearInterval(timer)
}

/** Simula el HC-SR04 recorriendo el suelo: un punto cada 140 ms, en cm. */
export function subscribeToGround(onPoint: (distanceCm: number) => void) {
  const mound = { column: 2 + Math.random() * 3, row: 3 + Math.random() * 3 }
  const ditch = 6 + Math.random() * 2
  let index = 0
  const timer = setInterval(() => {
    const row = Math.floor(index / 10)
    const column = index % 10
    const height =
      8 * Math.exp(-((column - mound.column) ** 2 + (row - mound.row) ** 2) / 5) -
      6 * Math.exp(-((column - ditch) ** 2) / 2)
    onPoint(+(60 - height + noise(0.8)).toFixed(1))
    index += 1
  }, 140)
  return () => clearInterval(timer)
}

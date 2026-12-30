/** Reglas de captura. Vienen del proyecto original y del rango de cada sensor. */
export const MAX_INCLINATION = 15

export const SENSORS = [
  { id: 'tfluna', model: 'TF-Luna', name: 'LiDAR', role: 'Mide la distancia a cada lindero', range: '0.2 a 8 m' },
  { id: 'imx477', model: 'IMX477', name: 'Cámara', role: 'Muestra dónde apunta el láser', range: '12.3 MP' },
  { id: 'mpu6050', model: 'MPU6050', name: 'Giroscopio', role: 'Vigila que el equipo esté nivelado', range: '±15° útiles' },
  { id: 'hcsr04', model: 'HC-SR04', name: 'Ultrasónico', role: 'Recorre las irregularidades del suelo', range: '2 cm a 4 m' },
] as const

export type Tone = 'ok' | 'warn' | 'bad'
export interface Rating {
  label: string
  tone: Tone
}

export const isLevel = (degrees: number) => Math.abs(degrees) <= MAX_INCLINATION

export function rateSignal(value: number): Rating {
  if (value >= 10_000) return { label: 'Muy buena', tone: 'ok' }
  if (value >= 4_000) return { label: 'Buena', tone: 'ok' }
  if (value >= 2_000) return { label: 'Aceptable', tone: 'ok' }
  if (value >= 1_000) return { label: 'Baja', tone: 'warn' }
  return { label: 'Muy baja', tone: 'bad' }
}

/** La cámara entrega cada métrica en su propia escala; aquí se llevan todas a 0–100. */
export const cameraPercent = {
  quality: (value: number) => Math.min(value * 100, 100),
  sharpness: (value: number) => Math.min((value / 500) * 100, 100),
  luminosity: (value: number) => Math.min((value / 255) * 100, 100),
  reliability: (value: number) => Math.min(value, 100),
}

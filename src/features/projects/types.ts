import type { LotShape, Side } from '@/components/site-plan/geometry'

export const CATEGORIES = [
  'Residencial',
  'Comercial',
  'Industrial',
  'Infraestructura',
  'Remodelación',
  'Obra civil',
  'Obra pública',
  'Arquitectónico',
] as const

export type Category = (typeof CATEGORIES)[number]
export type { LotShape, Side }
export type ReadingMode = 'simple' | 'dual'

/** Métricas de la cámara IMX477 en el momento de la lectura. */
export interface CameraMetrics {
  resolution: string
  /** 0–1 */
  quality: number
  /** 0–500 */
  sharpness: number
  /** 0–255 */
  luminosity: number
  /** 0–100 */
  reliability: number
  laserDetected: boolean
}

/** Una lectura combina TF-Luna, MPU6050 e IMX477 sobre un lado del terreno. */
export interface Reading {
  id: string
  side: Side
  mode: ReadingMode
  distanceM: number
  /** En modo dual, las dos mitades que se sumaron. */
  parts?: [number, number]
  signal: number
  temperatureC: number
  inclinationDeg: number
  apertureDeg: number
  camera: CameraMetrics
  takenAt: string
}

export type ReadingInput = Omit<Reading, 'id' | 'takenAt'>

/** Barrido de irregularidades con el HC-SR04: distancias al suelo en cm. */
export interface ReliefSurvey {
  points: number[]
  takenAt: string
}

export interface Project {
  id: string
  name: string
  category: Category
  description: string
  shape: LotShape
  lat: number
  lng: number
  photo: string | null
  createdAt: string
  readings: Reading[]
  relief: ReliefSurvey | null
}

export type ProjectInput = Pick<Project, 'name' | 'category' | 'description' | 'shape' | 'lat' | 'lng' | 'photo'>

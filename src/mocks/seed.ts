import type { User } from '@/features/auth/types'
import type { Project, Reading, Side } from '@/features/projects/types'

export interface Account extends User {
  password: string
}

export const DEMO_ID = 'demo'

export function seedAccounts(): Account[] {
  return [
    {
      id: DEMO_ID,
      username: 'demo',
      firstName: 'Andrea',
      lastName: 'Cruz',
      email: 'demo@geova.mx',
      password: 'Geova2026!',
    },
  ]
}

function daysAgo(days: number, hour = 10, minute = 0) {
  const date = new Date()
  date.setDate(date.getDate() - days)
  date.setHours(hour, minute, 0, 0)
  return new Date(Math.min(date.getTime(), Date.now())).toISOString()
}

type ReadingSeed = [side: Side, distance: number, signal: number, inclination: number, reliability: number]

function readings(days: number, rows: ReadingSeed[], dual = false): Reading[] {
  return rows.map(([side, distanceM, signal, inclinationDeg, reliability], index) => ({
    id: `${side}-${days}`,
    side,
    mode: dual ? 'dual' : 'simple',
    distanceM,
    ...(dual && { parts: [+(distanceM * 0.48).toFixed(2), +(distanceM * 0.52).toFixed(2)] as [number, number] }),
    signal,
    temperatureC: 27.4 + index * 0.7,
    inclinationDeg,
    apertureDeg: 21.5 + index * 1.4,
    camera: {
      resolution: '1920 × 1080',
      quality: 0.93 - index * 0.04,
      sharpness: 412 - index * 23,
      luminosity: 168 + index * 9,
      reliability,
      laserDetected: true,
    },
    takenAt: daysAgo(days, 10, 12 + index * 4),
  }))
}

/** Suelo con un montículo y una zanja, para que el relieve tenga algo que contar. */
function reliefPoints(rows: number) {
  return Array.from({ length: rows * 10 }, (_, index) => {
    const row = Math.floor(index / 10)
    const column = index % 10
    const mound = 9 * Math.exp(-((column - 2.6) ** 2 + (row - rows * 0.36) ** 2) / 5)
    const ditch = 7.5 * Math.exp(-((column - 7) ** 2) / 2.4) * (0.55 + (0.45 * row) / rows)
    const texture = Math.sin(index * 12.9898) * 0.7
    return +(62 - mound + ditch + texture).toFixed(1)
  })
}

export function seedProjects(): Project[] {
  return [
    {
      id: 'suchiapa',
      name: 'Casa Suchiapa',
      category: 'Residencial',
      description:
        'Lote de esquina para vivienda de una planta. El lindero sur colinda con una barda existente que hay que respetar.',
      shape: 'quad',
      lat: 16.6248,
      lng: -93.0952,
      photo: '/ejemplos/casa-suchiapa.webp',
      createdAt: daysAgo(1, 9),
      readings: readings(0, [
        ['north', 7.42, 12480, 2.1, 94],
        ['east', 5.1, 8960, -3.8, 91],
      ]),
      relief: null,
    },
    {
      id: 'terraza-norte',
      name: 'Terraza norte del campus',
      category: 'Obra pública',
      description: 'Explanada entre los edificios de docencia. Se nivelará para colocar piso y una techumbre ligera.',
      shape: 'quad',
      lat: 16.6152,
      lng: -93.0899,
      photo: '/ejemplos/campus.webp',
      createdAt: daysAgo(3),
      readings: readings(
        2,
        [
          ['north', 12.36, 14210, 1.4, 96],
          ['east', 7.05, 11870, -2.2, 93],
          ['south', 11.84, 9340, 4.6, 88],
          ['west', 7.61, 10520, 0.8, 95],
        ],
        true,
      ),
      relief: { points: reliefPoints(12), takenAt: daysAgo(2, 12, 40) },
    },
    {
      id: 'bodega-libramiento',
      name: 'Bodega del libramiento',
      category: 'Industrial',
      description: 'Ampliación de la zona de carga. Falta confirmar el acceso para camiones antes de medir.',
      shape: 'quad',
      lat: 16.7327,
      lng: -93.1286,
      photo: '/ejemplos/bodega.webp',
      createdAt: daysAgo(3, 16),
      readings: [],
      relief: null,
    },
    {
      id: 'jardin-triangular',
      name: 'Jardín de la glorieta',
      category: 'Arquitectónico',
      description: 'Remanente triangular junto a la glorieta. Se convertirá en jardín de bajo riego.',
      shape: 'triangle',
      lat: 16.7541,
      lng: -93.1157,
      photo: '/ejemplos/jardin.webp',
      createdAt: daysAgo(5, 12),
      readings: readings(4, [
        ['north', 6.9, 7420, 5.2, 90],
        ['east', 5.48, 6880, -6.9, 86],
        ['south', 7.73, 3150, 9.4, 78],
      ]),
      relief: null,
    },
    {
      id: 'local-centro',
      name: 'Local en el centro',
      category: 'Comercial',
      description: 'Local de planta baja para cafetería. Los muros laterales no son paralelos.',
      shape: 'quad',
      lat: 16.7519,
      lng: -93.1163,
      photo: '/ejemplos/local-centro.webp',
      createdAt: daysAgo(12),
      readings: readings(11, [
        ['north', 4.12, 15230, 0.6, 97],
        ['east', 7.86, 9120, 1.9, 92],
        ['south', 5.04, 13980, -1.1, 95],
        ['west', 7.71, 8770, 3.3, 90],
      ]),
      relief: null,
    },
    {
      id: 'puente-peatonal',
      name: 'Apoyo del puente peatonal',
      category: 'Infraestructura',
      description: 'Superficie para la zapata del apoyo oriente. Requiere revisar el relieve antes de excavar.',
      shape: 'quad',
      lat: 16.7068,
      lng: -93.0128,
      photo: '/ejemplos/puente.webp',
      createdAt: daysAgo(26),
      readings: readings(25, [
        ['north', 3.52, 11240, -4.4, 93],
        ['east', 3.48, 10890, -3.7, 92],
        ['south', 3.61, 12030, -2.9, 94],
        ['west', 3.44, 11560, -4.1, 93],
      ]),
      relief: { points: reliefPoints(8), takenAt: daysAgo(25, 13) },
    },
  ]
}

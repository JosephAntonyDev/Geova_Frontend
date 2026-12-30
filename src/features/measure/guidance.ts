import type { Hint } from '@/simulator/SiteSim'
import { MAX_INCLINATION } from './rules'

export interface Guidance {
  tone: 'ok' | 'warn' | 'danger' | 'info'
  text: string
  /** Qué ofrece el botón del aviso, si hace falta alguno. */
  action?: 'place' | 'dual'
}

interface Situation {
  hint: Hint
  level: boolean
  dual: boolean
  secondHalf: boolean
}

/** Un solo consejo a la vez: lo siguiente que la persona tiene que hacer. */
export function guide({ hint, level, dual, secondHalf }: Situation): Guidance {
  if (!level && hint !== 'busy')
    return { tone: 'danger', text: `Endereza el trípode: el límite es ${MAX_INCLINATION}°`, action: hint === 'walk' ? 'place' : undefined }
  switch (hint) {
    case 'busy':
      return { tone: 'info', text: secondHalf ? 'Girando hacia el otro extremo…' : 'Colocando el equipo…' }
    case 'walk':
      return { tone: 'warn', text: 'Lleva el equipo al círculo ámbar', action: 'place' }
    case 'left':
      return { tone: 'warn', text: 'Gira a la izquierda hasta tocar el jalón', action: 'place' }
    case 'right':
      return { tone: 'warn', text: 'Gira a la derecha hasta tocar el jalón', action: 'place' }
    case 'up':
      return { tone: 'warn', text: 'Apunta más arriba, al jalón', action: 'place' }
    case 'down':
      return { tone: 'warn', text: 'Apunta más abajo, al jalón', action: 'place' }
    case 'range':
      return dual
        ? { tone: 'danger', text: 'Queda fuera de alcance: el lindero mide más de 16 m' }
        : { tone: 'warn', text: 'Está a más de 8 m. Mídelo en dos partes', action: 'dual' }
    case 'ready':
      return { tone: 'ok', text: secondHalf ? 'Listo para la segunda mitad' : 'Láser en el jalón. Ya puedes capturar' }
  }
}

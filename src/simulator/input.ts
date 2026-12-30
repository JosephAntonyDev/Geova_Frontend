import type { SiteSim } from './SiteSim'

export type Move = 'forward' | 'back' | 'turnLeft' | 'turnRight' | 'strafeLeft' | 'strafeRight' | 'run'

const KEYS: Record<string, Move> = {
  ArrowUp: 'forward',
  ArrowDown: 'back',
  ArrowLeft: 'turnLeft',
  ArrowRight: 'turnRight',
  KeyW: 'forward',
  KeyS: 'back',
  KeyA: 'strafeLeft',
  KeyD: 'strafeRight',
  ShiftLeft: 'run',
  ShiftRight: 'run',
}

/** Las flechas ya tienen otro uso dentro de campos, opciones y ventanas abiertas. */
const isBusy = (target: EventTarget | null) =>
  !!document.querySelector('dialog[open]') ||
  (target instanceof HTMLElement && !!target.closest('input, textarea, select, [contenteditable], [role="slider"]'))

const TAP_MS = 70

/** Reúne teclado y botones en pantalla en un solo juego de controles. */
export class SiteInput {
  private readonly held = new Map<string, Move>()
  private readonly pending = new Map<string, ReturnType<typeof setTimeout>>()
  private readonly sim: SiteSim

  constructor(sim: SiteSim) {
    this.sim = sim
  }

  press(source: string, move: Move) {
    clearTimeout(this.pending.get(source))
    this.held.set(source, move)
    this.apply()
  }

  release(source: string) {
    if (this.held.delete(source)) this.apply()
  }

  /** Suelta después de un mínimo, para que un toque rápido también mueva el equipo. */
  tap(source: string) {
    this.pending.set(source, setTimeout(() => this.release(source), TAP_MS))
  }

  private apply() {
    const moves = new Set(this.held.values())
    const axis = (plus: Move, minus: Move) => Number(moves.has(plus)) - Number(moves.has(minus))
    Object.assign(this.sim.controls, {
      forward: axis('forward', 'back'),
      strafe: axis('strafeRight', 'strafeLeft'),
      turn: axis('turnLeft', 'turnRight'),
      run: moves.has('run'),
    })
  }

  listen(onZoom: (factor: number) => void) {
    const down = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || isBusy(event.target)) return
      if (event.key === '+' || event.key === '-') onZoom(event.key === '+' ? 1.15 : 1 / 1.15)
      const move = KEYS[event.code]
      if (!move) return
      if (event.code.startsWith('Arrow')) event.preventDefault()
      this.press(event.code, move)
    }
    const up = (event: KeyboardEvent) => this.tap(event.code)
    const clear = () => {
      this.held.clear()
      this.apply()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
      clear()
    }
  }
}

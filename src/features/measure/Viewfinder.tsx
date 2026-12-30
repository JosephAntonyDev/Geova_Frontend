import { memo, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { format } from '@/lib/format'
import { isLevel, MAX_INCLINATION } from './rules'
import type { SensorFrame } from './useSensorFeed'

/**
 * Escena simulada. Al conectar la cámara real se sustituye por
 * <img src={streamUrl} className="size-full object-cover" />
 */
const Scene = memo(function Scene() {
  return (
    <>
      <rect x="-1500" y="-1200" width="3000" height="1300" fill="url(#sky)" />
      <path d="M-1500 60 L-980 -70 L-690 0 L-380 -120 L-60 -20 L240 -90 L560 -10 L900 -110 L1500 40 V120 H-1500Z" fill="#7d90a3" />
      <path d="M-1500 80 L-1050 20 L-620 62 L-200 10 L160 56 L620 8 L1020 60 L1500 24 V140 H-1500Z" fill="#5f7386" />
      <rect x="-1500" y="80" width="3000" height="1300" fill="url(#ground)" />
      <g stroke="#6d5b41" strokeOpacity="0.35" strokeWidth="2">
        {Array.from({ length: 17 }, (_, index) => (
          <line key={index} x1={(index - 8) * 60} y1="80" x2={(index - 8) * 420} y2="900" />
        ))}
        {[96, 122, 164, 232, 340, 510, 780].map((y) => (
          <line key={y} x1="-1500" x2="1500" y1={y} y2={y} />
        ))}
      </g>
      {/* Barda de colindancia */}
      <path d="M-760 -8 L-150 34 V120 L-760 176Z" fill="#c9c3b6" />
      <path d="M-760 -8 L-150 34 V44 L-760 6Z" fill="#e3ded2" />
      <path d="M150 34 L760 -8 V176 L150 120Z" fill="#b8b1a2" />
      <path d="M150 34 L760 -8 V6 L150 44Z" fill="#d6d0c2" />
      {/* Jalón topográfico: el blanco al que apunta el láser */}
      <ellipse cx="6" cy="262" rx="46" ry="8" fill="#2f2718" fillOpacity="0.4" />
      <g>
        {Array.from({ length: 9 }, (_, index) => (
          <rect key={index} x="-9" y={-190 + index * 50} width="18" height="50" fill={index % 2 ? '#f5f2ea' : '#c8322b'} />
        ))}
        <rect x="-9" y="-190" width="5" height="450" fill="#fff" fillOpacity="0.3" />
      </g>
      <circle r="26" fill="#ff2d20" fillOpacity="0.28" />
      <circle r="8" fill="#ff4a3d" />
      <circle r="3.5" fill="#fff" />
    </>
  )
})

interface ViewfinderProps {
  frame: SensorFrame | undefined
  /** Cambia con cada captura para disparar el destello del obturador. */
  shutterKey: number
  children?: ReactNode
  className?: string
}

export function Viewfinder({ frame, shutterKey, children, className }: ViewfinderProps) {
  const tilt = frame?.inclinationDeg ?? 0
  const level = isLevel(tilt)
  return (
    <div className={cn('relative isolate overflow-hidden bg-sunken', className)}>
      {frame && (
        <svg
          viewBox="-800 -450 1600 900"
          preserveAspectRatio="xMidYMid slice"
          role="img"
          aria-label="Vista simulada de la cámara, con el láser sobre un jalón"
          className="absolute inset-0 size-full"
        >
          <defs>
            <linearGradient id="sky" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0.5" stopColor="#8fb0cb" />
              <stop offset="1" stopColor="#e6ddcc" />
            </linearGradient>
            <linearGradient id="ground" x1="0" x2="0" y1="0" y2="1">
              <stop stopColor="#b9a27c" />
              <stop offset="0.5" stopColor="#85704e" />
            </linearGradient>
          </defs>
          <g style={{ transform: `rotate(${-tilt}deg)`, transition: 'transform 220ms linear' }}>
            <Scene />
          </g>
          <Reticle level={level} />
        </svg>
      )}
      {shutterKey > 0 && (
        <div key={shutterKey} aria-hidden className="pointer-events-none absolute inset-0 animate-shutter bg-white" />
      )}
      {children}
    </div>
  )
}

function Reticle({ level }: { level: boolean }) {
  const color = level ? 'var(--brand)' : 'var(--danger)'
  return (
    <g fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" vectorEffect="non-scaling-stroke">
      <circle r="78" stroke="#031328" strokeOpacity="0.35" strokeWidth="9" />
      <circle r="78" />
      {[0, 90, 180, 270].map((angle) => (
        <line key={angle} x1="54" x2="124" transform={`rotate(${angle})`} />
      ))}
    </g>
  )
}

/** Recorrido visible del nivel, un poco mayor que el rango útil. */
const LEVEL_RANGE = 24

/** Nivel de burbuja: la misma lectura que cualquier topógrafo ya sabe interpretar. */
export function BubbleLevel({ degrees, className }: { degrees: number; className?: string }) {
  const level = isLevel(degrees)
  const position = 50 + (Math.max(-LEVEL_RANGE, Math.min(LEVEL_RANGE, degrees)) / LEVEL_RANGE) * 42
  const safe = (MAX_INCLINATION / LEVEL_RANGE) * 42
  return (
    <div className={cn('flex items-center gap-3 rounded-full bg-navy/85 py-2 pr-4 pl-2 text-on-navy', className)}>
      <div
        role="meter"
        aria-label="Inclinación"
        aria-valuemin={-LEVEL_RANGE}
        aria-valuemax={LEVEL_RANGE}
        aria-valuenow={Math.round(degrees)}
        aria-valuetext={`${format.degrees(degrees)}, ${level ? 'nivelado' : 'fuera de rango'}`}
        className={cn(
          'relative h-7 min-w-0 flex-1 overflow-hidden rounded-full transition-colors',
          level ? 'bg-[#a9d65c]' : 'bg-[#ff8585]',
        )}
      >
        <span className="absolute inset-y-0 border-x-2 border-navy/60" style={{ left: `${50 - safe}%`, right: `${50 - safe}%` }} />
        <span className="absolute inset-y-1 left-1/2 w-px bg-navy/50" />
        <span
          className="absolute top-1/2 h-5 w-9 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/80 shadow-[inset_0_-3px_5px_rgb(3_19_40/0.25)] transition-[left] duration-200 ease-linear"
          style={{ left: `${position}%` }}
        />
      </div>
      <span className="w-14 text-right font-semibold tabular-nums">{format.degrees(degrees)}</span>
    </div>
  )
}

import { Activity, ArrowLeft, Check, CircleQuestionMark, Crosshair, Play, PlugZap, Waves } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { paths } from '@/app/paths'
import { sideLabel, sidesOf } from '@/components/site-plan/geometry'
import { SitePlan } from '@/components/site-plan/SitePlan'
import { StatusIcon } from '@/components/ui/Alert'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Segmented'
import { EmptyState } from '@/components/ui/states'
import { DEVICE_LABEL, useDevice } from '@/features/device/device'
import { DeviceDot } from '@/features/device/DeviceDot'
import { usePreferences } from '@/features/profile/preferences'
import { lengthsOf, progressOf } from '@/features/projects/progress'
import { ProjectGate } from '@/features/projects/ProjectGate'
import { useRemoveReading, useSaveReading } from '@/features/projects/queries'
import { SignalRating } from '@/features/projects/ReadingsCard'
import type { Project, ReadingMode, Side } from '@/features/projects/types'
import { format } from '@/lib/format'
import { errorMessage } from '@/lib/notify'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { useMediaQuery } from '@/lib/useMediaQuery'
import { useSiteSim } from '@/simulator/useSiteSim'
import { toReading } from './combine'
import { guide } from './guidance'
import { HowToDialog } from './HowToDialog'
import { LiveSignalsDialog } from './LiveSignalsDialog'
import { isLevel } from './rules'
import { SideSelector } from './SideSelector'
import { useSensorFeed, type SensorFrame } from './useSensorFeed'
import { Viewfinder } from './Viewfinder'

export default function MeasurePage() {
  return <ProjectGate>{(project) => <Cockpit project={project} />}</ProjectGate>
}

const MODES = [
  { value: 'simple', label: 'Simple' },
  { value: 'dual', label: 'Dual' },
] as const

/** Resultado de la última captura. Vive en el visor: un toast taparía el botón de capturar. */
interface Notice {
  tone: 'ok' | 'danger'
  text: string
  undo?: () => void
}

const NOTICE_MS = 8000

function Cockpit({ project }: { project: Project }) {
  useDocumentTitle(`Medir ${project.name}`)
  const { plan, missing } = progressOf(project)
  const { status: device, connect, setDialogOpen } = useDevice()

  /** null: ya no hay lado en curso, el croquis está completo. */
  const [side, setSide] = useState<Side | null>(missing[0] ?? null)
  const [mode, setMode] = useState<ReadingMode>('simple')
  const [firstHalf, setFirstHalf] = useState<SensorFrame | null>(null)
  const [paused, setPaused] = useState(false)
  const [shutterKey, setShutterKey] = useState(0)
  const [showSignals, setShowSignals] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(null)

  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), NOTICE_MS)
    return () => clearTimeout(timer)
  }, [notice])

  const save = useSaveReading(project.id)
  const remove = useRemoveReading(project.id)

  const guideSeen = usePreferences((state) => state.measureGuideSeen)
  const markGuideSeen = usePreferences((state) => state.markMeasureGuideSeen)
  const [showGuide, setShowGuide] = useState(!guideSeen)

  const live = device === 'connected' && !paused
  const calm = useMediaQuery('(prefers-reduced-motion: reduce)')
  const { sim, input, hint } = useSiteSim(project.shape, lengthsOf(project), live)
  const { frame, frames } = useSensorFeed(live, sim.sense, `${side} ${mode} ${!!firstHalf}`)
  const level = !!frame && isLevel(frame.inclinationDeg)
  const canCapture = level && hint === 'ready' && frame.camera.laserDetected
  const guidance = side && frame ? guide({ hint, level, dual: mode === 'dual', secondHalf: !!firstHalf }) : null

  // El equipo empieza ya colocado en el primer lindero pendiente
  useEffect(() => {
    sim.aimAt(missing[0] ? { side: missing[0], dual: false, secondHalf: false } : null, true)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al entrar; después manda `aim`
  }, [sim])

  // Al deshabilitarse mientras el equipo se mueve, el botón pierde el foco: se lo devolvemos para
  // que Enter siga capturando lado tras lado.
  const captureButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (canCapture && document.activeElement === document.body) captureButton.current?.focus({ preventScroll: true })
  }, [canCapture])

  function aim(nextSide: Side | null, nextMode: ReadingMode, half: SensorFrame | null) {
    setSide(nextSide)
    setMode(nextMode)
    setFirstHalf(half)
    sim.aimAt(nextSide && { side: nextSide, dual: nextMode === 'dual', secondHalf: !!half }, calm)
  }

  function onError(error: Error) {
    setNotice({ tone: 'danger', text: `No se guardó el cambio. ${errorMessage(error)}` })
  }

  function capture() {
    if (!frame || !side || !canCapture) return
    setShutterKey((key) => key + 1)

    if (mode === 'dual' && !firstHalf) {
      aim(side, mode, frame)
      return
    }

    const previous = project.readings.find((reading) => reading.side === side)
    const label = sideLabel(side, project.shape)
    const reading = toReading(side, frame, firstHalf)
    save.mutate(reading, {
      onSuccess: (saved) => {
        aim(progressOf(saved).missing[0] ?? null, mode, null)
        setNotice({
          tone: 'ok',
          text: `${label}: ${format.meters(reading.distanceM)}`,
          undo: () => {
            if (previous) save.mutate(previous, { onError })
            else remove.mutate(side, { onError })
            aim(side, mode, null)
            setNotice(null)
          },
        })
      },
      onError,
    })
  }

  return (
    <div className="flex h-dvh flex-col bg-surface">
      <header className="flex h-14 shrink-0 items-center gap-1 px-2 sm:gap-2 sm:px-3">
        <Link
          to={paths.project(project.id)}
          aria-label="Salir de la medición"
          className="grid size-11 shrink-0 place-items-center rounded-control hover:bg-sunken"
        >
          <ArrowLeft aria-hidden className="size-5" />
        </Link>
        <h1 className="type-title min-w-0 flex-1 truncate text-lg">{project.name}</h1>
        <Button variant="ghost" size="sm" icon={CircleQuestionMark} onClick={() => setShowGuide(true)} aria-label="Cómo se mide" className="max-sm:px-2.5">
          <span className="max-sm:hidden">Cómo se mide</span>
        </Button>
        <Button variant="ghost" size="sm" icon={Activity} onClick={() => setShowSignals(true)} aria-label="Señales" className="max-sm:px-2.5">
          <span className="max-sm:hidden">Señales</span>
        </Button>
        <button
          type="button"
          onClick={() => setDialogOpen(true)}
          aria-label={DEVICE_LABEL[device]}
          className="flex h-11 items-center gap-2 rounded-control px-3 text-sm font-semibold text-ink-2 hover:bg-sunken hover:text-ink"
        >
          <DeviceDot />
          <span className="max-sm:hidden">{DEVICE_LABEL[device]}</span>
        </button>
      </header>

      <div className="grid min-h-0 flex-1 max-lg:grid-rows-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="relative isolate min-h-0 overflow-hidden bg-sunken lg:rounded-tr-card">
          {device !== 'connected' ? (
            <div className="grid size-full place-items-center overflow-y-auto">
              <EmptyState
                className="py-6"
                visual={<PlugZap aria-hidden className="size-9 text-brand-text" />}
                title="El equipo no está conectado"
                action={
                  <Button variant="primary" loading={device === 'connecting'} onClick={connect}>
                    Conectar equipo
                  </Button>
                }
              >
                Enciéndelo y conéctate a su misma red. Lo que ya mediste está guardado.
              </EmptyState>
            </div>
          ) : paused ? (
            <div className="grid size-full place-items-center">
              <Button variant="primary" size="lg" icon={Play} onClick={() => setPaused(false)}>
                Activar cámara
              </Button>
            </div>
          ) : (
            <Viewfinder
              project={project}
              plan={plan}
              sim={sim}
              input={input}
              hint={hint}
              guidance={guidance}
              onGuidance={(action) => (action === 'dual' ? aim(side, 'dual', null) : sim.place(calm))}
              edge={side ? sidesOf(project.shape).indexOf(side) : -1}
              frame={frame}
              shutterKey={shutterKey}
              notice={notice && <CaptureNotice {...notice} />}
              onPause={() => setPaused(true)}
            />
          )}
        </div>

        <section aria-label="Captura" className="flex min-h-0 flex-col gap-3 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-4">
          <SitePlan
            compact
            plan={plan}
            shape={project.shape}
            active={side ?? undefined}
            aim={{ dual: mode === 'dual', secondHalf: !!firstHalf }}
            onSelect={(next) => !save.isPending && aim(next, mode, null)}
            className="min-h-36 flex-1 rounded-control border border-line bg-bg max-lg:hidden"
          />
          <SideSelector
            project={project}
            active={side}
            disabled={save.isPending}
            onSelect={(next) => aim(next, mode, null)}
          />
          {side ? (
            <>
              <div className="flex items-end justify-between gap-3">
                <p aria-label="Distancia actual" className="type-reading text-5xl tabular-nums sm:text-6xl">
                  {frame?.distanceM ? format.decimal(frame.distanceM + (firstHalf?.distanceM ?? 0)) : '– –'}
                  <span className="ml-1.5 text-2xl text-ink-3">m</span>
                </p>
                <Segmented
                  label="Modo de medición"
                  options={MODES}
                  value={mode}
                  disabled={save.isPending}
                  onChange={(next) => aim(side, next, null)}
                />
              </div>
              <p className="flex min-h-5 justify-between gap-3 text-sm text-ink-3">
                {firstHalf ? (
                  <>
                    <span>Primera mitad: {format.meters(firstHalf.distanceM)}</span>
                    <button
                      type="button"
                      onClick={() => aim(side, mode, null)}
                      className="font-semibold text-brand-text underline underline-offset-4"
                    >
                      Repetirla
                    </button>
                  </>
                ) : mode === 'dual' ? (
                  <span>Para más de 8 m: colócate a la mitad y mide hacia cada extremo.</span>
                ) : (
                  frame && (
                    <>
                      <span>
                        Señal <SignalRating value={frame.signal} />
                      </span>
                      <span className="tabular-nums">{format.celsius(frame.temperatureC)}</span>
                    </>
                  )
                )}
              </p>
              <Button
                ref={captureButton}
                autoFocus
                variant="primary"
                size="lg"
                icon={Crosshair}
                disabled={!canCapture}
                loading={save.isPending}
                onClick={capture}
              >
                {mode === 'dual'
                  ? firstHalf
                    ? 'Capturar segunda mitad'
                    : 'Capturar primera mitad'
                  : `Capturar ${sideLabel(side, project.shape)}`}
              </Button>
            </>
          ) : (
            <div className="flex flex-col gap-3">
              <div>
                <h2 className="type-display text-3xl">
                  {plan.area ? format.area(plan.area) : 'Las medidas no cierran'}
                </h2>
                <p className="mt-1.5 text-ink-2">
                  {plan.area
                    ? 'Croquis completo. Toca un lindero si quieres repetirlo.'
                    : 'Un lindero mide más que los demás juntos. Tócalo para repetirlo.'}
                </p>
              </div>
              <ButtonLink variant="primary" size="lg" icon={Check} to={paths.project(project.id)}>
                Ver resultado
              </ButtonLink>
              <ButtonLink icon={Waves} to={paths.relief(project.id)}>
                Medir relieve
              </ButtonLink>
            </div>
          )}
        </section>
      </div>
      <LiveSignalsDialog open={showSignals} onClose={() => setShowSignals(false)} frames={live ? frames : []} />
      <HowToDialog
        open={showGuide}
        onClose={() => {
          setShowGuide(false)
          markGuideSeen()
        }}
      />
    </div>
  )
}

function CaptureNotice({ tone, text, undo }: Notice) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className="flex min-h-11 animate-rise items-center gap-2.5 self-center rounded-control bg-surface/95 py-1 pr-1 pl-2.5 text-sm font-semibold shadow-float"
    >
      <StatusIcon tone={tone} size="sm" />
      <span className={undo ? 'tabular-nums' : 'py-1.5 pr-2'}>{text}</span>
      {undo && (
        <button type="button" onClick={undo} className="h-9 rounded-md px-3 text-brand-text hover:bg-sunken">
          Deshacer
        </button>
      )}
    </div>
  )
}

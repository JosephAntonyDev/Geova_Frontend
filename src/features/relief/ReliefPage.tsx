import { Box, ChartSpline, Play, RotateCcw, Square, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { paths } from '@/app/paths'
import { LineChart } from '@/components/charts/LineChart'
import { Alert } from '@/components/ui/Alert'
import { Button, IconButton } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { PageHeader } from '@/components/ui/PageHeader'
import { Segmented } from '@/components/ui/Segmented'
import { EmptyState } from '@/components/ui/states'
import { useDevice } from '@/features/device/device'
import { ProjectGate } from '@/features/projects/ProjectGate'
import { useRemoveRelief, useSaveRelief } from '@/features/projects/queries'
import type { Project } from '@/features/projects/types'
import { format, plural } from '@/lib/format'
import { errorMessage, notify } from '@/lib/notify'
import { POINTS_PER_ROW, reliefStats, toHeights } from './relief'
import { ReliefSurface } from './ReliefSurface'
import { useGroundScan } from './useGroundScan'

export default function ReliefPage() {
  return <ProjectGate>{(project) => <Relief project={project} />}</ProjectGate>
}

/** Con menos de tres filas no hay superficie que dibujar. */
const MIN_POINTS = POINTS_PER_ROW * 3

type Pending = 'replace' | 'delete' | null

function Relief({ project }: { project: Project }) {
  const { status, connect } = useDevice()
  const [scanning, setScanning] = useState(false)
  const [confirming, setConfirming] = useState<Pending>(null)
  const connected = status === 'connected'
  const scan = useGroundScan(scanning && connected)
  const save = useSaveRelief(project.id)
  const remove = useRemoveRelief(project.id)
  const { relief } = project

  function begin() {
    scan.reset()
    setConfirming(null)
    setScanning(true)
  }

  function finish() {
    save.mutate(scan.points, {
      onSuccess: () => {
        setScanning(false)
        notify.success('Relieve guardado', { description: plural(scan.points.length, 'punto', 'puntos') })
      },
      onError: (error) => notify.error('El barrido no se guardó', { description: errorMessage(error) }),
    })
  }

  function content() {
    if (scanning) {
      return (
        <ScanCard
          points={scan.points}
          saving={save.isPending}
          onFinish={finish}
          onDiscard={() => setScanning(false)}
        />
      )
    }
    if (relief) return <ReliefResult points={relief.points} />
    return (
      <Card>
        <EmptyState
          title="Recorre el suelo con el sensor"
          action={
            <Button variant="primary" size="lg" icon={Play} disabled={!connected} onClick={begin}>
              Iniciar barrido
            </Button>
          }
        >
          Avanza en línea recta y regresa por el carril siguiente. Cada diez puntos forman una fila de la superficie.
        </EmptyState>
      </Card>
    )
  }

  return (
    <>
      <PageHeader
        title="Relieve del suelo"
        back={{ to: paths.project(project.id), label: project.name }}
        actions={
          relief &&
          !scanning && (
            <>
              <Button
                icon={RotateCcw}
                disabled={!connected}
                onClick={() => setConfirming('replace')}
                className="max-sm:flex-1"
              >
                Nuevo barrido
              </Button>
              <IconButton
                variant="secondary"
                icon={Trash2}
                label="Borrar relieve"
                className="hover:text-danger"
                onClick={() => setConfirming('delete')}
              />
            </>
          )
        }
      >
        {relief && !scanning && <span>Medido el {format.date(relief.takenAt)}</span>}
      </PageHeader>

      {!connected && (
        <Alert
          tone="warn"
          className="mb-5"
          title={scanning ? 'Se perdió la conexión' : 'El equipo no está conectado'}
          action={
            <Button size="sm" loading={status === 'connecting'} onClick={connect}>
              Conectar
            </Button>
          }
        >
          {scanning ? 'El barrido está en pausa y conserva sus puntos.' : 'Conéctalo para hacer un barrido.'}
        </Alert>
      )}
      {content()}

      <ConfirmDialog
        open={confirming === 'replace'}
        onClose={() => setConfirming(null)}
        onConfirm={begin}
        tone="warn"
        title="¿Hacer un barrido nuevo?"
        description="El relieve actual se conserva hasta que guardes el nuevo."
        confirmLabel="Iniciar barrido"
      />
      <ConfirmDialog
        open={confirming === 'delete'}
        onClose={() => setConfirming(null)}
        onConfirm={() =>
          remove.mutate(undefined, {
            onSuccess: () => {
              setConfirming(null)
              notify.success('Relieve borrado')
            },
          })
        }
        title="¿Borrar el relieve?"
        description={relief && `Se borran sus ${plural(relief.points.length, 'punto', 'puntos')}. No se puede deshacer.`}
        confirmLabel="Borrar relieve"
        loading={remove.isPending}
        error={remove.error && errorMessage(remove.error)}
      />
    </>
  )
}

interface ScanCardProps {
  points: number[]
  saving: boolean
  onFinish: () => void
  onDiscard: () => void
}

function ScanCard({ points, saving, onFinish, onDiscard }: ScanCardProps) {
  const pending = MIN_POINTS - points.length
  const latest = points.at(-1)
  return (
    <Card>
      <CardHeader
        title={plural(points.length, 'punto', 'puntos')}
        note={pending > 0 ? `Faltan ${pending} para formar una superficie` : 'Ya puedes terminar cuando quieras'}
        action={
          <p className="type-reading text-4xl tabular-nums">{latest ? format.centimeters(latest) : 'Esperando…'}</p>
        }
      />
      {/* Se grafica la altura, no la distancia: así un montículo se ve hacia arriba */}
      <LineChart
        label="Altura del suelo en vivo"
        data={toHeights(points).heights.map((value, index) => ({ label: `Punto ${index + 1}`, value }))}
        format={format.signedCentimeters}
        formatTick={(value) => `${value} cm`}
        domain={[-10, 10]}
        baseline={0}
        xLabels={['Inicio', 'Ahora']}
        className="mx-3 h-64 sm:h-80"
      />
      <footer className="flex flex-col-reverse gap-2 border-t border-line p-4 sm:flex-row sm:justify-end">
        <Button variant="ghost" disabled={saving} onClick={onDiscard}>
          Descartar
        </Button>
        <Button variant="primary" icon={Square} loading={saving} disabled={pending > 0} onClick={onFinish}>
          Terminar y guardar
        </Button>
      </footer>
    </Card>
  )
}

const VIEWS = [
  { value: 'surface', label: 'Superficie', icon: Box },
  { value: 'profile', label: 'Perfil', icon: ChartSpline },
] as const

function ReliefResult({ points }: { points: number[] }) {
  const [view, setView] = useState<'surface' | 'profile'>('surface')
  const stats = reliefStats(points)!
  const { heights } = toHeights(points)
  return (
    <Card className="overflow-hidden">
      <CardHeader
        title={`Desnivel de ${format.centimeters(stats.span)}`}
        note="Diferencia entre el punto más alto y el más hondo"
        action={<Segmented label="Vista del relieve" options={VIEWS} value={view} onChange={setView} />}
      />
      <div className="px-4 pb-5 sm:px-5">
        {view === 'surface' ? (
          <ReliefSurface points={points} />
        ) : (
          <LineChart
            label="Perfil del suelo"
            data={heights.map((value, index) => ({ label: `Punto ${index + 1}`, value }))}
            format={format.signedCentimeters}
            formatTick={(value) => `${value} cm`}
            baseline={0}
            xLabels={['Punto 1', `Punto ${points.length}`]}
            className="h-72 sm:h-96"
          />
        )}
      </div>
      <dl className="grid grid-cols-2 border-t border-line sm:grid-cols-4">
        {[
          ['Más alto', format.signedCentimeters(stats.highest)],
          ['Más hondo', format.signedCentimeters(stats.lowest)],
          ['Distancia promedio', format.centimeters(stats.meanCm)],
          ['Puntos', format.integer(stats.count)],
        ].map(([term, value]) => (
          <div key={term} className="p-3 sm:px-5 sm:py-4">
            <dt className="text-sm text-ink-3">{term}</dt>
            <dd className="type-reading mt-1 text-2xl">{value}</dd>
          </div>
        ))}
      </dl>
      <details className="border-t border-line">
        <summary className="px-4 py-3.5 font-semibold hover:bg-surface-2 sm:px-5">Ver todos los puntos</summary>
        <div className="overflow-x-auto px-4 pb-5 sm:px-5">
          <table className="w-full min-w-xl text-right text-sm tabular-nums">
            <caption className="pb-2 text-left text-ink-3">Distancia del sensor al suelo, en centímetros</caption>
            <thead className="text-ink-3">
              <tr>
                <th scope="col" className="py-1.5 text-left font-medium">
                  Fila
                </th>
                {Array.from({ length: POINTS_PER_ROW }, (_, index) => (
                  <th scope="col" key={index} className="font-medium">
                    {index + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: Math.ceil(points.length / POINTS_PER_ROW) }, (_, row) => (
                <tr key={row} className="border-t border-line">
                  <th scope="row" className="py-1.5 text-left font-medium text-ink-3">
                    {row + 1}
                  </th>
                  {points.slice(row * POINTS_PER_ROW, (row + 1) * POINTS_PER_ROW).map((point, index) => (
                    <td key={index}>{point.toFixed(1)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </Card>
  )
}

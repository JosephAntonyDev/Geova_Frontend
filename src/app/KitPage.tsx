import { Crosshair, Pencil, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { ColumnChart } from '@/components/charts/ColumnChart'
import { buildPlan } from '@/components/site-plan/geometry'
import { SitePlan } from '@/components/site-plan/SitePlan'
import { Alert } from '@/components/ui/Alert'
import { Badge } from '@/components/ui/Badge'
import { Button, IconButton } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { Dialog } from '@/components/ui/Dialog'
import { PasswordField, SelectField, TextAreaField, TextField } from '@/components/ui/Field'
import { Meter } from '@/components/ui/Meter'
import { PageHeader } from '@/components/ui/PageHeader'
import { Segmented } from '@/components/ui/Segmented'
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/states'
import { notify } from '@/lib/notify'

function Section({ title, file, children }: { title: string; file: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader title={title} note={file} />
      <div className="flex flex-col gap-4 px-4 pb-5 sm:px-5">{children}</div>
    </Card>
  )
}

const row = 'flex flex-wrap items-center gap-2'

/** Catálogo vivo del kit. Solo existe en desarrollo: npm run dev → /componentes */
export default function KitPage() {
  const [dialog, setDialog] = useState<'plain' | 'danger' | null>(null)
  const [segment, setSegment] = useState<'a' | 'b'>('a')
  const close = () => setDialog(null)
  return (
    <>
      <PageHeader title="Componentes">Todo lo reutilizable de Geova, en sus estados reales.</PageHeader>
      <div className="grid items-start gap-5 wide:grid-cols-2">
        <Section title="Botones" file="components/ui/Button.tsx">
          <div className={row}>
            <Button variant="primary">Primario</Button>
            <Button>Secundario</Button>
            <Button variant="ghost">Discreto</Button>
            <Button variant="danger">Peligro</Button>
            <Button variant="danger-ghost">Peligro discreto</Button>
          </div>
          <div className={row}>
            <Button variant="primary" size="lg" icon={Crosshair}>
              Grande con icono
            </Button>
            <Button size="sm">Chico</Button>
            <Button variant="primary" loading>
              Guardando
            </Button>
            <Button disabled>Deshabilitado</Button>
            <IconButton icon={Pencil} label="Editar" variant="secondary" />
            <IconButton icon={Trash2} label="Eliminar" />
          </div>
        </Section>
        <Section title="Avisos" file="components/ui/Alert.tsx y lib/notify.ts">
          <Alert tone="info">Información útil, sin urgencia.</Alert>
          <Alert tone="ok">Algo terminó bien y sigue visible.</Alert>
          <Alert tone="warn" title="Falta un paso" action={<Button size="sm">Resolver</Button>}>
            Con acción a la derecha.
          </Alert>
          <Alert tone="danger" title="No se guardó">
            Qué pasó y cómo salir de ahí.
          </Alert>
          <div className={row}>
            <Button onClick={() => notify.success('Guardado', { action: { label: 'Deshacer', onClick: () => {} } })}>
              Aviso de éxito
            </Button>
            <Button onClick={() => notify.error('No se guardó', { description: 'Revisa tu conexión.' })}>
              Aviso de error
            </Button>
          </div>
        </Section>
        <Section title="Campos" file="components/ui/Field.tsx">
          <TextField label="Texto" hint="Con ayuda debajo" placeholder="Casa Suchiapa" />
          <TextField label="Con error" defaultValue="a" placeholder="Casa Suchiapa" error="Usa al menos 3 caracteres" />
          <PasswordField label="Contraseña" placeholder="Tu contraseña" />
          <SelectField label="Selección">
            <option>Residencial</option>
            <option>Comercial</option>
          </SelectField>
          <TextAreaField label="Texto largo" placeholder="Qué se va a construir, colindancias, accesos…" optional />
          <Segmented
            label="Opciones"
            options={[
              { value: 'a', label: 'Simple' },
              { value: 'b', label: 'Dual' },
            ]}
            value={segment}
            onChange={setSegment}
            className="self-start"
          />
        </Section>
        <Section title="Modales" file="components/ui/Dialog.tsx y ConfirmDialog.tsx">
          <div className={row}>
            <Button onClick={() => setDialog('plain')}>Modal</Button>
            <Button variant="danger-ghost" onClick={() => setDialog('danger')}>
              Confirmación
            </Button>
          </div>
        </Section>
        <Section title="Estados" file="components/ui/states.tsx">
          <EmptyState title="Vacío" action={<Button variant="primary">Acción</Button>} className="py-6">
            Qué falta y cómo llenarlo.
          </EmptyState>
          <ErrorState title="Error al cargar" error={new Error('No hubo respuesta del servidor.')} onRetry={() => {}} />
          <Skeleton className="h-10" />
        </Section>
        <Section title="Datos" file="components/charts, site-plan, ui/Badge.tsx y ui/Meter.tsx">
          <div className={row}>
            <Badge>Sin medir</Badge>
            <Badge tone="brand">En proceso</Badge>
            <Badge tone="ok">Medido</Badge>
            <Badge tone="danger">Revisar lados</Badge>
          </div>
          <Meter label="Nitidez" value={82} display="82 %" />
          <ColumnChart
            label="Ejemplo"
            columns={['Norte', 'Este', 'Sur'].map((label, index) => ({
              label,
              value: 8 - index * 2,
              display: String(8 - index * 2),
            }))}
          />
          <SitePlan
            plan={buildPlan('quad', { north: 7.42, east: 5.1, south: 6.88 })}
            shape="quad"
            className="h-72 rounded-control"
          />
        </Section>
      </div>
      <Dialog open={dialog === 'plain'} onClose={close} title="Título del modal" description="Una línea de contexto." footer={<Button onClick={close}>Cerrar</Button>}>
        Contenido con desplazamiento propio cuando no cabe.
      </Dialog>
      <ConfirmDialog
        open={dialog === 'danger'}
        onClose={close}
        onConfirm={close}
        title="¿Eliminar este elemento?"
        description="Explica qué se pierde."
        confirmLabel="Eliminar elemento"
      />
    </>
  )
}

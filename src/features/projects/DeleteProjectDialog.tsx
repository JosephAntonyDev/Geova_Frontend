import { useNavigate } from 'react-router'
import { paths } from '@/app/paths'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { useDevice } from '@/features/device/device'
import { plural } from '@/lib/format'
import { errorMessage, notify } from '@/lib/notify'
import { useDeleteProject } from './queries'
import type { Project } from './types'

interface DeleteProjectDialogProps {
  project: Project
  open: boolean
  onClose: () => void
}

/** Las lecturas viven en el equipo: sin conexión no se pueden borrar junto con el proyecto. */
export function DeleteProjectDialog({ project, open, onClose }: DeleteProjectDialogProps) {
  const navigate = useNavigate()
  const connected = useDevice((state) => state.status === 'connected')
  const remove = useDeleteProject()

  const losses = [
    project.readings.length > 0 && plural(project.readings.length, 'lectura de lindero', 'lecturas de linderos'),
    project.relief && `un barrido de relieve de ${plural(project.relief.points.length, 'punto', 'puntos')}`,
  ].filter((loss): loss is string => !!loss)

  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      title={`¿Eliminar «${project.name}»?`}
      description={
        losses.length
          ? `También se borran ${new Intl.ListFormat('es').format(losses)}. No se puede deshacer.`
          : 'Aún no tiene mediciones. No se puede deshacer.'
      }
      confirmLabel="Eliminar proyecto"
      blockedReason={
        losses.length > 0 && !connected && 'Conecta el equipo para eliminarlo: las lecturas están guardadas ahí.'
      }
      loading={remove.isPending}
      error={remove.error && errorMessage(remove.error)}
      onConfirm={() =>
        remove.mutate(project.id, {
          onSuccess: () => {
            navigate(paths.projects, { replace: true })
            notify.success('Proyecto eliminado')
          },
        })
      }
    />
  )
}

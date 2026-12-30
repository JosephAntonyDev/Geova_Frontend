import { useNavigate } from 'react-router'
import { paths } from '@/app/paths'
import { PageHeader } from '@/components/ui/PageHeader'
import { notify } from '@/lib/notify'
import { ProjectForm } from './ProjectForm'
import { useCreateProject } from './queries'

export default function NewProjectPage() {
  const navigate = useNavigate()
  const create = useCreateProject()
  return (
    <>
      <PageHeader title="Nuevo proyecto" back={{ to: paths.projects, label: 'Proyectos' }}>
        Registra el terreno. Las medidas se toman después, en sitio.
      </PageHeader>
      <ProjectForm
        submitLabel="Crear proyecto"
        cancelTo={paths.projects}
        loading={create.isPending}
        error={create.error}
        onSubmit={(input) =>
          create.mutate(input, {
            onSuccess: (project) => {
              notify.success('Proyecto creado', { description: 'Ya puedes medir su primer lado.' })
              navigate(paths.project(project.id), { replace: true })
            },
          })
        }
      />
    </>
  )
}

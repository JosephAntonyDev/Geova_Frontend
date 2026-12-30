import { useNavigate } from 'react-router'
import { paths } from '@/app/paths'
import { PageHeader } from '@/components/ui/PageHeader'
import { notify } from '@/lib/notify'
import { ProjectForm } from './ProjectForm'
import { ProjectGate } from './ProjectGate'
import { useUpdateProject } from './queries'
import type { Project } from './types'

export default function EditProjectPage() {
  return <ProjectGate>{(project) => <EditProject project={project} />}</ProjectGate>
}

function EditProject({ project }: { project: Project }) {
  const navigate = useNavigate()
  const update = useUpdateProject(project.id)
  const back = paths.project(project.id)
  return (
    <>
      <PageHeader title="Editar proyecto" back={{ to: back, label: project.name }} />
      <ProjectForm
        project={project}
        submitLabel="Guardar cambios"
        cancelTo={back}
        loading={update.isPending}
        error={update.error}
        onSubmit={(input) =>
          update.mutate(input, {
            onSuccess: () => {
              notify.success('Cambios guardados')
              navigate(back, { replace: true })
            },
          })
        }
      />
    </>
  )
}

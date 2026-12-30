import { zodResolver } from '@hookform/resolvers/zod'
import { Square, Triangle } from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import { LocationPicker } from '@/components/map/LocationPicker'
import { Alert } from '@/components/ui/Alert'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { SelectField, TextAreaField, TextField } from '@/components/ui/Field'
import { PhotoField } from '@/components/ui/PhotoField'
import { Segmented } from '@/components/ui/Segmented'
import { errorMessage } from '@/lib/notify'
import { projectSchema, type ProjectFormInput, type ProjectFormValues } from './schema'
import { CATEGORIES, type Project, type ProjectInput } from './types'

const SHAPES = [
  { value: 'quad', label: 'Cuatro lados', icon: Square },
  { value: 'triangle', label: 'Tres lados', icon: Triangle },
] as const

interface ProjectFormProps {
  project?: Project
  submitLabel: string
  cancelTo: string
  loading: boolean
  error: unknown
  onSubmit: (input: ProjectInput) => void
}

/** Un solo formulario para crear y editar. */
export function ProjectForm({ project, submitLabel, cancelTo, loading, error, onSubmit }: ProjectFormProps) {
  const { register, control, handleSubmit, formState } = useForm<ProjectFormInput, unknown, ProjectFormValues>({
    resolver: zodResolver(projectSchema),
    mode: 'onTouched',
    defaultValues: {
      name: project?.name ?? '',
      category: project?.category,
      description: project?.description ?? '',
      shape: project?.shape ?? 'quad',
      location: project && { lat: project.lat, lng: project.lng },
      photo: project?.photo ?? null,
    },
  })
  const { errors } = formState
  const measured = !!project?.readings.length

  return (
    <form
      noValidate
      onSubmit={handleSubmit(({ location, ...values }) => onSubmit({ ...values, ...location }))}
      className="flex flex-col gap-5"
    >
      {!!error && <Alert tone="danger">{errorMessage(error)}</Alert>}
      <div className="grid items-stretch gap-5 wide:grid-cols-2">
        <Card className="flex flex-col gap-5 p-4 sm:p-5">
          <TextField
            label="Nombre del proyecto"
            placeholder="Casa Suchiapa"
            autoComplete="off"
            error={errors.name?.message}
            {...register('name')}
          />
          <SelectField label="Categoría" defaultValue="" error={errors.category?.message} {...register('category')}>
            <option value="" disabled>
              Elige una categoría
            </option>
            {CATEGORIES.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </SelectField>
          <TextAreaField
            label="Descripción"
            placeholder="Qué se va a construir, colindancias, accesos…"
            error={errors.description?.message}
            {...register('description')}
          />
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">Forma del terreno</span>
            <Controller
              control={control}
              name="shape"
              render={({ field }) => (
                <Segmented
                  label="Forma del terreno"
                  options={SHAPES}
                  value={field.value}
                  onChange={field.onChange}
                  disabled={measured}
                />
              )}
            />
            <p className="text-sm text-ink-3">
              {measured
                ? 'Ya tiene lecturas. Bórralas para cambiar la forma.'
                : 'Define cuántos linderos vas a medir.'}
            </p>
          </div>
        </Card>
        <Card className="flex flex-col gap-5 p-4 sm:p-5">
          <div className="flex flex-1 flex-col gap-1.5">
            <span className="text-sm font-semibold">Ubicación</span>
            <Controller
              control={control}
              name="location"
              render={({ field }) => (
                <LocationPicker
                  value={field.value ?? null}
                  onChange={field.onChange}
                  error={errors.location?.message}
                  className="wide:h-auto wide:min-h-72 wide:flex-1"
                />
              )}
            />
          </div>
        </Card>
      </div>
      <Card className="p-4 sm:p-5">
        <Controller
          control={control}
          name="photo"
          render={({ field }) => (
            <PhotoField
              label="Foto del terreno"
              hint="JPG, PNG o WebP. Ayuda a reconocerlo en campo."
              value={field.value}
              onChange={field.onChange}
            />
          )}
        />
      </Card>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <ButtonLink to={cancelTo}>Cancelar</ButtonLink>
        <Button type="submit" variant="primary" loading={loading}>
          {submitLabel}
        </Button>
      </div>
    </form>
  )
}

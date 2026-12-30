import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { LogOut, Monitor, Moon, Sun, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Avatar } from '@/app/layout/Avatar'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card, CardHeader } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { PasswordField, TextField } from '@/components/ui/Field'
import { PageHeader } from '@/components/ui/PageHeader'
import { Segmented } from '@/components/ui/Segmented'
import { PasswordRules } from '@/features/auth/PasswordRules'
import { passwordSchema, profileSchema } from '@/features/auth/schemas'
import { useCurrentUser, useSession } from '@/features/auth/session'
import type { ProfileInput } from '@/features/auth/types'
import { useProjects } from '@/features/projects/queries'
import { plural } from '@/lib/format'
import { errorMessage, notify } from '@/lib/notify'
// Al conectar las APIs: '@/services/auth'
import { authApi } from '@/mocks/auth'
import { usePreferences } from './preferences'

const THEMES = [
  { value: 'system', label: 'Sistema', icon: Monitor },
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'dark', label: 'Oscuro', icon: Moon },
] as const

export default function ProfilePage() {
  const user = useCurrentUser()
  const { data: projects } = useProjects()
  const { theme, setTheme } = usePreferences()
  return (
    <>
      <PageHeader title="Tu perfil" />
      <div className="grid items-start gap-5 wide:grid-cols-[20rem_minmax(0,1fr)]">
        <Card className="flex items-center gap-4 p-5 wide:flex-col wide:py-8 wide:text-center">
          <Avatar user={user} className="size-16 text-2xl wide:size-24 wide:text-4xl" />
          <div className="min-w-0">
            <p className="type-title truncate text-xl">
              {user.firstName} {user.lastName}
            </p>
            <p className="truncate text-ink-2">{user.email}</p>
            <p className="mt-1 text-sm text-ink-3">
              @{user.username}
              {projects && `, ${plural(projects.length, 'proyecto', 'proyectos')}`}
            </p>
          </div>
        </Card>
        <div className="flex min-w-0 flex-col gap-5">
          <ProfileForm />
          <PasswordForm />
          <Card>
            <CardHeader
              title="Apariencia"
              note="El tema oscuro cansa menos la vista de noche; el claro se lee mejor bajo el sol."
              action={<Segmented label="Tema" options={THEMES} value={theme} onChange={setTheme} />}
            />
            <div className="pb-1" />
          </Card>
          <AccountCard />
        </div>
      </div>
    </>
  )
}

function ProfileForm() {
  const user = useCurrentUser()
  const signIn = useSession((state) => state.signIn)
  const { register, handleSubmit, reset, formState } = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: { firstName: user.firstName, lastName: user.lastName, email: user.email },
    mode: 'onTouched',
  })
  const update = useMutation({
    mutationFn: (input: ProfileInput) => authApi.updateProfile(user.id, input),
    onSuccess: (saved) => {
      signIn(saved)
      reset(saved)
      notify.success('Datos guardados')
    },
  })
  const { errors, isDirty } = formState
  return (
    <Card>
      <CardHeader title="Datos personales" />
      <form
        noValidate
        onSubmit={handleSubmit((values) => update.mutate(values))}
        className="grid gap-4 px-4 pb-5 sm:grid-cols-2 sm:px-5"
      >
        {update.error && (
          <Alert tone="danger" className="sm:col-span-2">
            {errorMessage(update.error)}
          </Alert>
        )}
        <TextField
          label="Nombre"
          autoComplete="given-name"
          placeholder="Andrea"
          error={errors.firstName?.message}
          {...register('firstName')}
        />
        <TextField
          label="Apellidos"
          autoComplete="family-name"
          placeholder="Cruz López"
          error={errors.lastName?.message}
          {...register('lastName')}
        />
        <TextField
          label="Correo"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="nombre@correo.com"
          className="sm:col-span-2"
          error={errors.email?.message}
          {...register('email')}
        />
        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit" variant="primary" disabled={!isDirty} loading={update.isPending}>
            Guardar datos
          </Button>
          {isDirty && !update.isPending && (
            <Button variant="ghost" onClick={() => reset()}>
              Descartar
            </Button>
          )}
        </div>
      </form>
    </Card>
  )
}

function PasswordForm() {
  const user = useCurrentUser()
  const { register, handleSubmit, reset, control, formState } = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: { password: '', confirmation: '' },
    mode: 'onTouched',
  })
  const password = useWatch({ control, name: 'password' })
  const change = useMutation({
    mutationFn: (value: string) => authApi.changePassword(user.id, value),
    onSuccess: () => {
      reset()
      notify.success('Contraseña actualizada')
    },
  })
  const { errors, isDirty } = formState
  return (
    <Card>
      <CardHeader title="Contraseña" />
      <form
        noValidate
        onSubmit={handleSubmit((values) => change.mutate(values.password))}
        className="grid gap-4 px-4 pb-5 sm:grid-cols-2 sm:px-5"
      >
        {change.error && (
          <Alert tone="danger" className="sm:col-span-2">
            {errorMessage(change.error)}
          </Alert>
        )}
        <PasswordField
          label="Contraseña nueva"
          autoComplete="new-password"
          placeholder="Crea una contraseña"
          hint={<PasswordRules value={password} />}
          error={errors.password?.message}
          {...register('password')}
        />
        <PasswordField
          label="Repite la contraseña"
          autoComplete="new-password"
          placeholder="Escríbela otra vez"
          error={errors.confirmation?.message}
          {...register('confirmation')}
        />
        <Button type="submit" disabled={!isDirty} loading={change.isPending} className="justify-self-start">
          Cambiar contraseña
        </Button>
      </form>
    </Card>
  )
}

function AccountCard() {
  const user = useCurrentUser()
  const signOut = useSession((state) => state.signOut)
  const client = useQueryClient()
  const [confirming, setConfirming] = useState(false)

  function leave() {
    signOut()
    client.clear()
  }

  const remove = useMutation({
    mutationFn: () => authApi.deleteAccount(user.id),
    onSuccess: () => {
      leave()
      notify.success('Tu cuenta se eliminó')
    },
  })

  return (
    <Card className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
      <Button icon={LogOut} onClick={leave}>
        Cerrar sesión
      </Button>
      <Button variant="danger-ghost" icon={Trash2} onClick={() => setConfirming(true)}>
        Eliminar cuenta
      </Button>
      <ConfirmDialog
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => remove.mutate()}
        title="¿Eliminar tu cuenta?"
        description="Pierdes el acceso a tus proyectos y no se puede deshacer."
        confirmLabel="Eliminar cuenta"
        loading={remove.isPending}
        error={remove.error && errorMessage(remove.error)}
      />
    </Card>
  )
}

import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useLocation } from 'react-router'
import { paths } from '@/app/paths'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { PasswordField, TextField } from '@/components/ui/Field'
import { errorMessage, notify } from '@/lib/notify'
// Al conectar las APIs: '@/services/auth'
import { authApi } from '@/mocks/auth'
import { AuthLayout } from './AuthLayout'
import { PasswordRules } from './PasswordRules'
import { registerSchema } from './schemas'
import { useSession } from './session'
import type { RegisterInput } from './types'

export default function RegisterPage() {
  const signIn = useSession((state) => state.signIn)
  const location = useLocation()
  const create = useMutation({
    mutationFn: authApi.register,
    onSuccess: (user) => {
      signIn(user)
      notify.success(`Te damos la bienvenida, ${user.firstName}`)
    },
  })
  const { register, handleSubmit, control, formState } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { firstName: '', lastName: '', username: '', email: '', password: '' },
    mode: 'onTouched',
  })
  const { errors } = formState
  const password = useWatch({ control, name: 'password' })

  return (
    <AuthLayout
      long
      title="Crea tu cuenta"
      subtitle="Al terminar entras directo, sin iniciar sesión otra vez."
      footer={
        <>
          ¿Ya tienes cuenta?{' '}
          <Link to={paths.login} state={location.state} className="font-semibold text-brand-text underline underline-offset-4">
            Iniciar sesión
          </Link>
        </>
      }
    >
      <form noValidate onSubmit={handleSubmit((values) => create.mutate(values))} className="flex flex-col gap-4">
        {create.error && <Alert tone="danger">{errorMessage(create.error)}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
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
        </div>
        <TextField
          label="Nombre de usuario"
          autoComplete="username"
          autoCapitalize="none"
          placeholder="andrea_cruz"
          error={errors.username?.message}
          {...register('username')}
        />
        <TextField
          label="Correo"
          type="email"
          inputMode="email"
          placeholder="nombre@correo.com"
          autoComplete="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <PasswordField
          label="Contraseña"
          autoComplete="new-password"
          placeholder="Crea una contraseña"
          hint={<PasswordRules value={password} />}
          error={errors.password?.message}
          {...register('password')}
        />
        <Button type="submit" variant="primary" size="lg" loading={create.isPending} className="mt-1">
          Crear cuenta
        </Button>
      </form>
    </AuthLayout>
  )
}

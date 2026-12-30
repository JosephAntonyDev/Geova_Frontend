import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { Link, useLocation } from 'react-router'
import { paths } from '@/app/paths'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { PasswordField, TextField } from '@/components/ui/Field'
import { errorMessage } from '@/lib/notify'
// Al conectar las APIs: '@/services/auth'
import { authApi } from '@/mocks/auth'
import { DEMO_EMAIL, DEMO_PASSWORD } from '@/mocks/seed'
import { AuthLayout } from './AuthLayout'
import { loginSchema } from './schemas'
import { useSession } from './session'
import type { Credentials } from './types'

export default function LoginPage() {
  const signIn = useSession((state) => state.signIn)
  const location = useLocation()
  const login = useMutation({ mutationFn: authApi.login, onSuccess: signIn })
  const { register, handleSubmit, formState } = useForm<Credentials>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onTouched',
  })
  const { errors } = formState

  return (
    <AuthLayout
      title="Entra a medir"
      subtitle="Tus terrenos y sus croquis, en un solo lugar."
      footer={
        <>
          ¿Aún no tienes cuenta?{' '}
          <Link to={paths.register} state={location.state} className="font-semibold text-brand-text underline underline-offset-4">
            Crear cuenta
          </Link>
        </>
      }
    >
      <form noValidate onSubmit={handleSubmit((values) => login.mutate(values))} className="flex flex-col gap-4">
        {login.error && <Alert tone="danger">{errorMessage(login.error)}</Alert>}
        <TextField
          label="Correo"
          type="email"
          autoComplete="email"
          inputMode="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <PasswordField
          label="Contraseña"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <Button type="submit" variant="primary" size="lg" loading={login.isPending} className="mt-1">
          Iniciar sesión
        </Button>
        <Button
          disabled={login.isPending}
          onClick={() => login.mutate({ email: DEMO_EMAIL, password: DEMO_PASSWORD })}
        >
          Explorar con la cuenta demo
        </Button>
      </form>
    </AuthLayout>
  )
}

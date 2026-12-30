import { z } from 'zod'

const required = 'Este campo es obligatorio'

const email = z.string().trim().min(1, required).pipe(z.email('Escribe un correo válido, como nombre@correo.com'))
const personName = z
  .string()
  .trim()
  .min(1, required)
  .regex(/^[\p{L}\s'’-]{2,}$/u, 'Usa solo letras, mínimo dos')

/** Requisitos visibles: la persona los ve cumplirse mientras escribe. */
export const PASSWORD_RULES = [
  { label: '8 caracteres', test: (value: string) => value.length >= 8 },
  { label: 'Una mayúscula', test: (value: string) => /\p{Lu}/u.test(value) },
  { label: 'Un número', test: (value: string) => /\d/.test(value) },
  { label: 'Un símbolo', test: (value: string) => /[^\p{L}\d\s]/u.test(value) },
]

const newPassword = z
  .string()
  .min(1, required)
  .refine((value) => PASSWORD_RULES.every((rule) => rule.test(value)), 'La contraseña no cumple los requisitos')

export const loginSchema = z.object({ email, password: z.string().min(1, required) })

export const registerSchema = z.object({
  firstName: personName,
  lastName: personName,
  username: z
    .string()
    .trim()
    .min(1, required)
    .regex(/^\w{3,}$/, 'Mínimo 3 caracteres: letras, números o guion bajo'),
  email,
  password: newPassword,
})

export const profileSchema = z.object({ firstName: personName, lastName: personName, email })

export const passwordSchema = z
  .object({ password: newPassword, confirmation: z.string().min(1, required) })
  .refine((data) => data.password === data.confirmation, {
    path: ['confirmation'],
    message: 'Las contraseñas no coinciden',
  })

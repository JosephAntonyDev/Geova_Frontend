import { z } from 'zod'
import { CATEGORIES } from './types'

const required = 'Este campo es obligatorio'

export const projectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, required)
    .min(3, 'Usa al menos 3 caracteres')
    .regex(/^[\p{L}\d]/u, 'Empieza con una letra o un número'),
  category: z.enum(CATEGORIES, 'Elige una categoría'),
  description: z.string().trim().min(1, required).min(10, 'Cuenta un poco más: al menos 10 caracteres'),
  shape: z.enum(['quad', 'triangle']),
  location: z.object({ lat: z.number(), lng: z.number() }, 'Marca el terreno en el mapa'),
  // El diseño original la exigía. Si el backend la necesita, cambia a z.string('Agrega una foto').
  photo: z.string().nullable(),
})

export type ProjectFormInput = z.input<typeof projectSchema>
export type ProjectFormValues = z.output<typeof projectSchema>

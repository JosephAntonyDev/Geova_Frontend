import { Check } from 'lucide-react'
import type { ComponentProps } from 'react'
import arquitectonico from '@/assets/fotos/arquitectonico.webp'
import comercial from '@/assets/fotos/comercial.webp'
import industrial from '@/assets/fotos/industrial.webp'
import infraestructura from '@/assets/fotos/infraestructura.webp'
import obraCivil from '@/assets/fotos/obra-civil.webp'
import obraPublica from '@/assets/fotos/obra-publica.webp'
import remodelacion from '@/assets/fotos/remodelacion.webp'
import residencial from '@/assets/fotos/residencial.webp'
import { FieldError } from '@/components/ui/Field'
import { CATEGORIES, type Category } from './types'

const PHOTOS: Record<Category, string> = {
  Residencial: residencial,
  Comercial: comercial,
  Industrial: industrial,
  Infraestructura: infraestructura,
  Remodelación: remodelacion,
  'Obra civil': obraCivil,
  'Obra pública': obraPublica,
  Arquitectónico: arquitectonico,
}

/** Categorías con foto: se reconocen de un vistazo. Son radios nativos. */
export function CategoryPicker({ error, ...input }: ComponentProps<'input'> & { error?: string }) {
  return (
    <fieldset aria-describedby={error ? 'categoria-error' : undefined}>
      <legend className="mb-1.5 text-sm font-semibold">Categoría</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {CATEGORIES.map((category) => (
          <label
            key={category}
            className="group relative block overflow-hidden rounded-control border border-line-strong/60 bg-surface has-checked:border-brand has-checked:bg-brand-soft has-checked:shadow-[0_0_0_1px_var(--brand)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-data-2"
          >
            <input
              {...input}
              type="radio"
              value={category}
              aria-invalid={error ? true : undefined}
              className="absolute inset-0 z-10 size-full cursor-pointer opacity-0"
            />
            <img src={PHOTOS[category]} alt="" loading="lazy" className="aspect-3/2 w-full bg-sunken object-cover" />
            <span className="block truncate px-2.5 py-2 text-sm font-semibold">{category}</span>
            <span
              aria-hidden
              className="shape-octagon absolute top-1.5 right-1.5 hidden size-6 place-items-center bg-brand text-on-brand group-has-checked:grid"
            >
              <Check className="size-3.5" strokeWidth={3} />
            </span>
          </label>
        ))}
      </div>
      {error && (
        <div className="mt-1.5">
          <FieldError id="categoria-error">{error}</FieldError>
        </div>
      )}
    </fieldset>
  )
}

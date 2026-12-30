import anotar from '@/assets/fotos/anotar.webp'
import jalon from '@/assets/fotos/jalon.webp'
import tripode from '@/assets/fotos/tripode-obra.webp'
import { cn } from '@/lib/cn'

const STEPS = [
  {
    photo: tripode,
    title: 'Coloca el equipo',
    text: 'Pon el trípode en una esquina del terreno y nivélalo con la burbuja.',
  },
  {
    photo: jalon,
    title: 'Apunta al jalón',
    text: 'Otra persona sostiene el jalón en la esquina de enfrente. Llévale el láser.',
  },
  {
    photo: anotar,
    title: 'Captura y sigue',
    text: 'La distancia queda en el croquis. Repite en cada lindero hasta cerrarlo.',
  },
]

/** Los tres pasos del trabajo de campo, con fotos reales. */
export function MeasureSteps({ className }: { className?: string }) {
  return (
    <ol className={cn('grid gap-4 sm:grid-cols-3', className)}>
      {STEPS.map(({ photo, title, text }, index) => (
        <li key={title} className="max-sm:grid max-sm:grid-cols-[7.5rem_1fr] max-sm:items-center max-sm:gap-x-3.5">
          <img
            src={photo}
            alt=""
            loading="lazy"
            className="aspect-4/3 w-full rounded-control bg-sunken object-cover max-sm:row-span-2 max-sm:aspect-square"
          />
          <h3 className="type-title text-lg max-sm:self-end sm:mt-3">
            {index + 1}. {title}
          </h3>
          <p className="text-sm text-ink-2 max-sm:self-start sm:mt-1">{text}</p>
        </li>
      ))}
    </ol>
  )
}

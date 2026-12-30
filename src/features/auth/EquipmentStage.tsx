import equipment from '@/assets/equipo-geova.webp'
import { buildPlan } from '@/components/site-plan/geometry'
import { SitePlan } from '@/components/site-plan/SitePlan'
import { cn } from '@/lib/cn'

const plan = buildPlan('quad', { north: 7.42, east: 5.1, south: 6.88, west: 5.63 })

/** Posiciones en % sobre la foto del equipo. */
const callouts = [
  { top: 7.3, title: 'Cámara', text: 'Ves a dónde apuntas' },
  { top: 13.8, title: 'LiDAR', text: 'Distancia con láser' },
  { top: 28.8, title: 'Pantalla', text: 'El croquis se dibuja solo' },
]

/** El equipo real, con un croquis de verdad en su pantalla. */
export function EquipmentStage({ className }: { className?: string }) {
  return (
    <div data-theme="light" className={cn('relative overflow-hidden bg-[#e4eaf1] text-ink', className)}>
      <div aria-hidden className="absolute inset-0 bg-plan opacity-70" />
      <div className="absolute top-6 left-1/2 aspect-567/1045 w-52 -translate-x-1/2 sm:w-60 rail:top-[9%] rail:h-[95%] wide:[@media(min-height:44rem)]:left-[42%] rail:w-auto">
        <img src={equipment} alt="Equipo Geova: cabezal amarillo con cámara y LiDAR, pantalla y trípode" className="size-full" />
        <div data-theme="dark" className="absolute top-[18.2%] left-[20.2%] h-[21%] w-[70.6%] text-ink">
          <SitePlan plan={plan} shape="quad" compact className="size-full bg-none [&_circle]:stroke-surface" />
        </div>
        <ul className="hidden wide:[@media(min-height:44rem)]:block">
          {callouts.map((callout) => (
            <li
              key={callout.title}
              style={{ top: `${callout.top}%` }}
              className="absolute left-[61%] flex w-max -translate-y-1/2 items-center gap-3 nth-3:left-[93%]"
            >
              <span aria-hidden className="flex items-center">
                <span className="size-2 rounded-full border-2 border-ink bg-brand" />
                <span className={cn('h-px bg-ink', callout.title === 'Pantalla' ? 'w-10' : 'w-[calc(39vh*0.42)]')} />
              </span>
              <span className="leading-tight">
                <strong className="type-title block">{callout.title}</strong>
                <span className="text-sm text-ink-2">{callout.text}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

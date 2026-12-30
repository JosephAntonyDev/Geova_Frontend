import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'
import { PASSWORD_RULES } from './schemas'

export function PasswordRules({ value }: { value: string }) {
  return (
    <ul aria-label="Requisitos de la contraseña" className="grid grid-cols-2 gap-x-3 gap-y-1">
      {PASSWORD_RULES.map((rule) => {
        const met = rule.test(value)
        return (
          <li key={rule.label} className={cn('flex items-center gap-1.5', met && 'font-medium text-ok')}>
            {met ? (
              <Check aria-hidden className="size-4" strokeWidth={3} />
            ) : (
              <span aria-hidden className="mx-1.5 size-1 rounded-full bg-current" />
            )}
            {rule.label}
            {met && <span className="sr-only">, cumplido</span>}
          </li>
        )
      })}
    </ul>
  )
}

import { Badge } from '@/components/ui/Badge'
import { STATUS_LABEL, type ProjectStatus } from './progress'

const tones = { pending: 'neutral', progress: 'brand', done: 'ok', review: 'danger' } as const

export function StatusBadge({ status }: { status: ProjectStatus }) {
  return <Badge tone={tones[status]}>{STATUS_LABEL[status]}</Badge>
}

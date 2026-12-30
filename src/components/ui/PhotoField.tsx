import { ImagePlus, Trash2 } from 'lucide-react'
import { useId, useState, type DragEvent } from 'react'
import { cn } from '@/lib/cn'
import { downscaleImage } from '@/lib/image'
import { errorMessage } from '@/lib/notify'
import { Button } from './Button'
import { FieldError } from './Field'

interface PhotoFieldProps {
  label: string
  hint: string
  value: string | null
  onChange: (value: string | null) => void
}

/** Foto por clic, arrastre o cámara del celular, con vista previa inmediata. */
export function PhotoField({ label, hint, value, onChange }: PhotoFieldProps) {
  const id = useId()
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string>()

  async function load(file: File | undefined) {
    if (!file) return
    setError(undefined)
    try {
      onChange(await downscaleImage(file))
    } catch (cause) {
      setError(errorMessage(cause))
    }
  }

  function drop(event: DragEvent) {
    event.preventDefault()
    setDragging(false)
    void load(event.dataTransfer.files[0])
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">
        {label} <span className="font-normal text-ink-3">(opcional)</span>
      </span>
      <div
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={drop}
        className={cn(
          'relative overflow-hidden rounded-control border border-dashed border-line-strong bg-surface-2 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-data-2',
          dragging && 'border-solid border-brand bg-brand-soft',
        )}
      >
        <input
          id={id}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(event) => {
            void load(event.target.files?.[0])
            event.target.value = ''
          }}
        />
        {value ? (
          <div className="relative">
            <img src={value} alt="Vista previa de la foto del terreno" className="aspect-video w-full object-cover" />
            <div className="absolute right-2 bottom-2 flex gap-2">
              <label
                htmlFor={id}
                className="inline-flex h-9 items-center rounded-control bg-surface px-3 text-sm font-semibold shadow-float hover:bg-surface-2"
              >
                Cambiar
              </label>
              <Button size="sm" icon={Trash2} className="border-0 shadow-float" onClick={() => onChange(null)}>
                Quitar
              </Button>
            </div>
          </div>
        ) : (
          <label htmlFor={id} className="flex min-h-32 flex-col items-center justify-center gap-1 p-5 text-center">
            <ImagePlus aria-hidden className="size-6 text-ink-3" />
            <span className="font-semibold">{dragging ? 'Suelta la foto aquí' : 'Elegir o arrastrar una foto'}</span>
            <span className="text-sm text-ink-3">{hint}</span>
          </label>
        )}
      </div>
      <FieldError>{error}</FieldError>
    </div>
  )
}

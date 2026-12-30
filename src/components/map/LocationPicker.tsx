import { LocateFixed } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Marker, useMap, useMapEvents } from 'react-leaflet'
import { cn } from '@/lib/cn'
import { format } from '@/lib/format'
import { Button } from '../ui/Button'
import { FieldError } from '../ui/Field'
import { BaseMap } from './BaseMap'
import { MEXICO, pin } from './pin'

export interface Location {
  lat: number
  lng: number
}

interface LocationPickerProps {
  value: Location | null
  onChange: (value: Location) => void
  error?: string
  className?: string
}

function Pointer({ value, onChange }: Pick<LocationPickerProps, 'value' | 'onChange'>) {
  useMapEvents({ click: ({ latlng }) => onChange({ lat: latlng.lat, lng: latlng.lng }) })
  if (!value) return null
  return (
    <Marker
      position={value}
      icon={pin}
      draggable
      alt="Ubicación del terreno"
      eventHandlers={{
        dragend: ({ target }) => {
          const { lat, lng } = target.getLatLng()
          onChange({ lat, lng })
        },
      }}
    />
  )
}

/** Centra el mapa cuando la ubicación viene del GPS, no cuando la persona toca el mapa. */
function FlyTo({ target }: { target: Location | null }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.setView(target, 17)
  }, [map, target])
  return null
}

export function LocationPicker({ value, onChange, error, className }: LocationPickerProps) {
  const [initial] = useState(value)
  const [located, setLocated] = useState<Location | null>(null)
  const [locating, setLocating] = useState(false)
  const [gpsError, setGpsError] = useState<string>()

  function locate() {
    setGpsError(undefined)
    if (!navigator.geolocation) {
      setGpsError('Este navegador no comparte ubicación. Marca el punto en el mapa.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const location = { lat: coords.latitude, lng: coords.longitude }
        setLocating(false)
        setLocated(location)
        onChange(location)
      },
      () => {
        setLocating(false)
        setGpsError('No pudimos leer tu ubicación. Revisa el permiso del navegador o marca el punto en el mapa.')
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div
        className={cn('h-72 overflow-hidden rounded-control border border-line-strong', error && 'border-danger', className)}
      >
        <BaseMap center={initial ?? MEXICO} zoom={initial ? 16 : 5}>
          <Pointer
            value={value}
            onChange={(location) => {
              setGpsError(undefined)
              onChange(location)
            }}
          />
          <FlyTo target={located} />
        </BaseMap>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-ink-2 tabular-nums">
          {value ? format.coordinates(value.lat, value.lng) : 'Toca el mapa donde está el terreno.'}
        </p>
        <Button size="sm" icon={LocateFixed} loading={locating} onClick={locate}>
          Usar mi ubicación
        </Button>
      </div>
      <FieldError>{error ?? gpsError}</FieldError>
    </div>
  )
}

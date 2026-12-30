import { divIcon } from 'leaflet'

/** Centro del país: encuadre inicial cuando aún no hay ubicación. */
export const MEXICO: [number, number] = [23.6345, -102.5528]

/** Marcador propio: el octágono del equipo con la lente ámbar del logotipo. */
export const pin = divIcon({
  className: 'geova-pin',
  iconSize: [36, 46],
  iconAnchor: [18, 45],
  popupAnchor: [0, -42],
  html: `<svg width="36" height="46" viewBox="0 0 36 46" fill="none" aria-hidden="true">
    <path d="M18 45 11 32 1 25V11L11 1h14l10 10v14l-10 7z" fill="#031328" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="18" cy="17" r="7" fill="#f4a419"/></svg>`,
})

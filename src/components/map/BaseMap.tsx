import { MapContainer, TileLayer, type MapContainerProps } from 'react-leaflet'

/** Mapa base de toda la app. Cambiar de proveedor de mosaicos se hace solo aquí. */
export function BaseMap({ children, ...props }: MapContainerProps) {
  return (
    <MapContainer {...props}>
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        maxZoom={19}
      />
      {children}
    </MapContainer>
  )
}

import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect } from 'react'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import { TILES_ATRIBUICAO, TILES_URL } from './Mapa'

interface MapaPinoProps {
  latitude: number
  longitude: number
  /** Chamado ao arrastar o pino ou clicar no mapa. */
  onChange: (latitude: number, longitude: number) => void
  className?: string
}

const iconePino = L.divIcon({
  className: '',
  html: '<span class="block size-5 cursor-grab rounded-full border-[3px] border-white bg-primaria shadow-card"></span>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
})

/** Mantém o pino no centro quando a posição muda de fora (ex.: nova sugestão do CEP). */
function Seguir({ latitude, longitude }: { latitude: number; longitude: number }) {
  const mapa = useMap()
  useEffect(() => {
    mapa.setView([latitude, longitude])
  }, [mapa, latitude, longitude])
  return null
}

function CliqueMove({ onChange }: { onChange: MapaPinoProps['onChange'] }) {
  useMapEvents({ click: (e) => onChange(e.latlng.lat, e.latlng.lng) })
  return null
}

/**
 * Mini-mapa do formulário de negócio: o CEP sugere a posição e a pessoa arrasta o pino (ou clica
 * no mapa) até a porta do negócio. O ponto final vai como latitude/longitude no POST/PUT.
 */
export default function MapaPino({ latitude, longitude, onChange, className = '' }: MapaPinoProps) {
  return (
    <div className={`relative isolate h-64 overflow-hidden rounded-card border-[1.5px] border-borda ${className}`}>
      <MapContainer center={[latitude, longitude]} zoom={17} scrollWheelZoom className="absolute inset-0">
        <TileLayer url={TILES_URL} attribution={TILES_ATRIBUICAO} />
        <Seguir latitude={latitude} longitude={longitude} />
        <CliqueMove onChange={onChange} />
        <Marker
          position={[latitude, longitude]}
          icon={iconePino}
          draggable
          title="Arraste até a porta do negócio"
          eventHandlers={{
            dragend: (e) => {
              const { lat, lng } = (e.target as L.Marker).getLatLng()
              onChange(lat, lng)
            },
          }}
        />
      </MapContainer>
    </div>
  )
}

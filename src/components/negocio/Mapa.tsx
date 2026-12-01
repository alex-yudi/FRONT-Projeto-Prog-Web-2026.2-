import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect } from 'react'
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet'
import { useNavigate } from 'react-router'
import { useBairro } from '@/hooks/useBairro'
import { PATHS } from '@/routes/paths'
import type { Coordenada } from '@/utils/geo'

export interface Pino {
  id: number
  nome: string
  /** Amarelo = tem promoção; vermelho = só avisos; verde = sem novidades. */
  tipo: 'promo' | 'aviso' | 'neutro'
  latitude?: number
  longitude?: number
}

interface MapaProps {
  pinos: Pino[]
  className?: string
  /** Centro do mapa. Padrão: o `centro` do useBairro() (GPS, centro do bairro ou Mossoró). */
  centro?: Coordenada
  /** Posição do usuário para o pino "você está aqui". Padrão: o GPS do useBairro(). */
  voce?: Coordenada | null
}

const cores: Record<Pino['tipo'], string> = {
  promo: 'bg-destaque',
  aviso: 'bg-perigo',
  neutro: 'bg-primaria/70',
}

// Tiles do OpenStreetMap: gratuitos e sem chave (a CARTO passou a exigir chave). A política de uso
// do OSM pede a atribuição visível e uso leve, o que cabe num projeto acadêmico.
export const TILES_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
export const TILES_ATRIBUICAO = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'

function iconePino(tipo: Pino['tipo']) {
  return L.divIcon({
    className: '',
    html: `<span class="block size-3.5 rounded-full border-2 border-white shadow-card transition hover:scale-125 ${cores[tipo]}"></span>`,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  })
}

const iconeVoce = L.divIcon({
  className: '',
  html: '<span class="block size-4 rounded-full border-2 border-white bg-primaria shadow-card"></span>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
})

function Recentralizar({ centro }: { centro: Coordenada }) {
  const mapa = useMap()
  useEffect(() => {
    mapa.setView([centro.latitude, centro.longitude])
  }, [mapa, centro.latitude, centro.longitude])
  return null
}

/** Mapa do Feed e da Busca: tiles do OpenStreetMap com os negócios como pinos coloridos. */
export default function Mapa({ pinos, className = '', centro, voce }: MapaProps) {
  const navigate = useNavigate()
  const bairro = useBairro()
  const local = `${bairro.atual?.cidade ?? 'Mossoró'} · ${bairro.atual?.uf ?? 'RN'}`

  const centroMapa = centro ?? bairro.centro
  const posicaoVoce = voce === undefined ? bairro.gps : voce

  return (
    <div className={`relative isolate min-h-[260px] ${className}`} aria-label={`Mapa de ${local} com ${pinos.length} negócios`}>
      <MapContainer
        center={[centroMapa.latitude, centroMapa.longitude]}
        zoom={15}
        scrollWheelZoom
        className="absolute inset-0"
      >
        <TileLayer url={TILES_URL} attribution={TILES_ATRIBUICAO} />
        <Recentralizar centro={centroMapa} />
        {pinos
          .filter((p) => p.latitude !== undefined && p.longitude !== undefined)
          .map((p) => (
            <Marker
              key={p.id}
              position={[p.latitude!, p.longitude!]}
              icon={iconePino(p.tipo)}
              title={p.nome}
              alt={`Abrir ${p.nome}`}
              eventHandlers={{ click: () => navigate(PATHS.negocio(p.id)) }}
            />
          ))}
        {posicaoVoce && (
          <Marker
            position={[posicaoVoce.latitude, posicaoVoce.longitude]}
            icon={iconeVoce}
            title="Você está aqui"
            interactive={false}
          />
        )}
      </MapContainer>
      <span className="pointer-events-none absolute right-3 top-3 z-[1000] rounded-[4px] bg-white/80 px-1.5 py-0.5 font-rotulo text-[11px] font-bold tracking-wide text-texto-secundario">
        {local.toUpperCase()}
      </span>
    </div>
  )
}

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
  /** @deprecated Posição em % no mapa desenhado. Use latitude/longitude. */
  x?: number
  /** @deprecated Posição em % no mapa desenhado. Use latitude/longitude. */
  y?: number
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

  // Enquanto o Feed e a Busca mandarem pinos x/y, mantém o mapa desenhado (ver MapaDesenhado).
  if (pinos.some((p) => p.latitude === undefined && p.x !== undefined)) {
    return <MapaDesenhado pinos={pinos} className={className} local={local} />
  }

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

/** "Você está aqui" do mapa desenhado: mesma posição do pino verde grande do Figma. */
const VOCE = { x: 30, y: 54 }

/**
 * @deprecated Mapa estilizado em CSS, com pinos por porcentagem. Só existe até o Feed e a Busca
 * passarem latitude/longitude nos pinos; depois pode ser apagado.
 */
function MapaDesenhado({ pinos, className, local }: { pinos: Pino[]; className: string; local: string }) {
  const navigate = useNavigate()
  return (
    <div
      className={`relative min-h-[260px] overflow-hidden bg-mapa ${className}`}
      role="img"
      aria-label={`Mapa estilizado de ${local} com ${pinos.length} negócios`}
    >
      {/* ruas */}
      {[22, 57, 87].map((y) => (
        <div key={y} className="absolute inset-x-0 h-[3px] bg-white/50" style={{ top: `${y}%` }} />
      ))}
      {[10, 23, 38, 55, 78].map((x) => (
        <div key={x} className="absolute inset-y-0 w-[3px] bg-white/50" style={{ left: `${x}%` }} />
      ))}
      <div className="absolute inset-x-0 top-[34%] h-[6px] bg-white/80" />
      <div className="absolute inset-y-0 left-[38%] w-[6px] bg-white/80" />
      {/* rio e quadra verde */}
      <div className="absolute -left-[10%] top-[58%] h-[16%] w-[130%] origin-left rotate-[17deg] bg-mapa-rio" />
      <div className="absolute left-[63%] top-[58%] h-[12%] w-[10%] rounded-[3px] bg-mapa-verde" />

      <span className="absolute left-5 top-5 font-rotulo text-[11px] font-bold tracking-wide text-texto-secundario">
        {local.toUpperCase()}
      </span>

      {pinos.map((p) => (
        <button
          key={p.id}
          type="button"
          title={p.nome}
          aria-label={`Abrir ${p.nome}`}
          onClick={() => navigate(PATHS.negocio(p.id))}
          className={`absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-card transition hover:scale-125 ${cores[p.tipo]}`}
          style={{ left: `${p.x}%`, top: `${p.y}%` }}
        />
      ))}

      <span
        title="Você está aqui"
        className="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-primaria shadow-card"
        style={{ left: `${VOCE.x}%`, top: `${VOCE.y}%` }}
      />
    </div>
  )
}

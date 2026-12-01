import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import { MapContainer, Marker, TileLayer, Tooltip, useMap } from 'react-leaflet'
import { useNavigate } from 'react-router'
import { useBairro } from '@/hooks/useBairro'
import { PATHS } from '@/routes/paths'
import type { CategoriaNegocio } from '@/types'
import { emojiCategoriaNegocio } from '@/utils/format'
import { distanciaMetros, type Coordenada } from '@/utils/geo'

export interface Pino {
  id: number
  nome: string
  /** Amarelo = tem promoção; vermelho = só avisos; verde = sem novidades. */
  tipo: 'promo' | 'aviso' | 'neutro'
  /** Define o emoji dentro do pino. */
  categoria?: CategoriaNegocio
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
  neutro: 'bg-primaria',
}

const LEGENDA: { tipo: Pino['tipo']; rotulo: string }[] = [
  { tipo: 'promo', rotulo: 'Promoção' },
  { tipo: 'aviso', rotulo: 'Aviso' },
  { tipo: 'neutro', rotulo: 'Sem novidades' },
]

const AZUL_VOCE = 'bg-[#1a73e8]'

/** Quantos negócios, além da posição central, o enquadramento inicial tenta mostrar. */
const PINOS_NO_ENQUADRAMENTO = 5

// Tiles do OpenStreetMap: gratuitos e sem chave (a CARTO passou a exigir chave). A política de uso
// do OSM pede a atribuição visível e uso leve, o que cabe num projeto acadêmico.
export const TILES_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
export const TILES_ATRIBUICAO = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'

const icones = new Map<string, L.DivIcon>()

function iconePino(tipo: Pino['tipo'], categoria?: CategoriaNegocio) {
  const chave = `${tipo}|${categoria ?? ''}`
  let icone = icones.get(chave)
  if (!icone) {
    const emoji = categoria ? emojiCategoriaNegocio(categoria) : '📍'
    // Gota girada: o canto sem arredondamento vira a ponta, 21 px abaixo do centro.
    icone = L.divIcon({
      className: '',
      html: `<div class="relative size-[30px] -rotate-45 rounded-[50%_50%_50%_0] border-2 border-white shadow-[0_2px_6px_rgb(0_0_0/0.35)] transition hover:scale-110 ${cores[tipo]}"><span class="absolute inset-[3px] flex rotate-45 items-center justify-center rounded-full bg-white text-[13px] leading-none">${emoji}</span></div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 36],
      tooltipAnchor: [0, -34],
    })
    icones.set(chave, icone)
  }
  return icone
}

const iconeVoce = L.divIcon({
  className: '',
  html: `<span class="relative block size-[18px]"><span class="absolute inset-0 animate-ping rounded-full ${AZUL_VOCE} opacity-60"></span><span class="relative block size-[18px] rounded-full border-[3px] border-white ${AZUL_VOCE} shadow-[0_1px_4px_rgb(0_0_0/0.4)]"></span></span>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
})

type PinoComPosicao = Pino & { latitude: number; longitude: number }

/** Mostra o centro e os negócios mais próximos dele; sem negócios, só centraliza. */
function Enquadrar({ centro, pinos }: { centro: Coordenada; pinos: PinoComPosicao[] }) {
  const mapa = useMap()

  useEffect(() => {
    const proximos = [...pinos]
      .sort((a, b) => distanciaMetros(centro, a) - distanciaMetros(centro, b))
      .slice(0, PINOS_NO_ENQUADRAMENTO)
    if (proximos.length === 0) {
      mapa.setView([centro.latitude, centro.longitude], 15)
      return
    }
    const limites = L.latLngBounds([
      [centro.latitude, centro.longitude],
      ...proximos.map((p): [number, number] => [p.latitude, p.longitude]),
    ])
    mapa.fitBounds(limites, { padding: [56, 56], maxZoom: 16 })
  }, [mapa, centro, pinos])

  return null
}

function BotaoLocalizar() {
  const mapa = useMap()
  const { gps, statusGps, localizar } = useBairro()
  const [pediu, setPediu] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (ref.current) L.DomEvent.disableClickPropagation(ref.current)
  }, [])

  function aoClicar() {
    setPediu(true)
    if (gps) mapa.setView([gps.latitude, gps.longitude], Math.max(mapa.getZoom(), 15))
    localizar()
  }

  const falhou = pediu && (statusGps === 'negado' || statusGps === 'indisponivel')
  const buscando = statusGps === 'pedindo'

  return (
    <div ref={ref} className="absolute top-[82px] left-2.5 z-[1000] flex items-start gap-2">
      <button
        type="button"
        onClick={aoClicar}
        disabled={buscando}
        title={buscando ? 'Localizando…' : 'Minha localização'}
        aria-label={buscando ? 'Localizando…' : 'Ir para minha localização'}
        className="flex size-[34px] cursor-pointer items-center justify-center rounded-[4px] border-2 border-black/20 bg-white bg-clip-padding text-[#1a73e8] hover:bg-[#f4f4f4] disabled:cursor-wait"
      >
        <svg viewBox="0 0 24 24" className={`size-[18px] ${buscando ? 'animate-pulse' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="4" fill={gps ? 'currentColor' : 'none'} />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3" strokeLinecap="round" />
          <circle cx="12" cy="12" r="8" />
        </svg>
      </button>
      {falhou && (
        <p role="alert" className="max-w-[220px] rounded-[4px] bg-white px-2.5 py-1.5 font-rotulo text-xs text-perigo shadow-card">
          {statusGps === 'negado'
            ? 'A localização está bloqueada. Libere nas permissões do navegador.'
            : 'Não conseguimos sua localização agora. Tente de novo.'}
        </p>
      )}
    </div>
  )
}

function Legenda() {
  return (
    <ul
      aria-label="Legenda do mapa"
      className="pointer-events-none absolute bottom-3 left-3 z-[1000] flex flex-wrap gap-x-3 gap-y-1 rounded-[6px] bg-white/90 px-2.5 py-1.5 font-rotulo text-[11px] font-semibold text-texto-medio shadow-card"
    >
      {LEGENDA.map((l) => (
        <li key={l.tipo} className="flex items-center gap-1.5">
          <span className={`size-2.5 rounded-full ${cores[l.tipo]}`} aria-hidden="true" />
          {l.rotulo}
        </li>
      ))}
      <li className="flex items-center gap-1.5">
        <span className={`size-2.5 rounded-full ${AZUL_VOCE}`} aria-hidden="true" />
        Você
      </li>
    </ul>
  )
}

/** Mapa do Feed e da Busca: tiles do OpenStreetMap com os negócios como pinos coloridos. */
export default function Mapa({ pinos, className = '', centro, voce }: MapaProps) {
  const navigate = useNavigate()
  const bairro = useBairro()
  const local = `${bairro.atual?.cidade ?? 'Mossoró'} · ${bairro.atual?.uf ?? 'RN'}`

  const centroMapa = centro ?? bairro.centro
  const posicaoVoce = voce === undefined ? bairro.gps : voce
  const { latitude: lat, longitude: lng } = centroMapa
  const centroEstavel = useMemo(() => ({ latitude: lat, longitude: lng }), [lat, lng])
  const comPosicao = useMemo(
    () => pinos.filter((p): p is PinoComPosicao => p.latitude !== undefined && p.longitude !== undefined),
    [pinos],
  )

  return (
    <div className={`relative isolate min-h-[260px] ${className}`} aria-label={`Mapa de ${local} com ${pinos.length} negócios`}>
      <MapContainer center={[lat, lng]} zoom={15} scrollWheelZoom className="absolute inset-0">
        <TileLayer url={TILES_URL} attribution={TILES_ATRIBUICAO} className="saturate-[.4]" />
        <Enquadrar centro={centroEstavel} pinos={comPosicao} />
        {comPosicao.map((p) => (
          <Marker
            key={p.id}
            position={[p.latitude, p.longitude]}
            icon={iconePino(p.tipo, p.categoria)}
            alt={`Abrir ${p.nome}`}
            eventHandlers={{ click: () => navigate(PATHS.negocio(p.id)) }}
          >
            <Tooltip direction="top">{p.nome}</Tooltip>
          </Marker>
        ))}
        {posicaoVoce && (
          <Marker
            position={[posicaoVoce.latitude, posicaoVoce.longitude]}
            icon={iconeVoce}
            title="Você está aqui"
            interactive={false}
            zIndexOffset={-100}
          />
        )}
        <BotaoLocalizar />
        <Legenda />
      </MapContainer>
      <span className="pointer-events-none absolute top-3 right-3 z-[1000] rounded-[4px] bg-white/80 px-1.5 py-0.5 font-rotulo text-[11px] font-bold tracking-wide text-texto-secundario">
        {local.toUpperCase()}
      </span>
    </div>
  )
}

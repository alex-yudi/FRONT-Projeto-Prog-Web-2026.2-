import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { useLocalizacao, type StatusGps } from '@/hooks/useLocalizacao'
import { getBairros } from '@/services/bairros.service'
import type { BairroResponse, NegocioFiltros } from '@/types'
import { CENTRO_MOSSORO, distanciaMetros, RAIO_PADRAO_METROS, type Coordenada } from '@/utils/geo'

/**
 * Regra de localização (resumo):
 * - GPS liberado e o bairro selecionado é o do usuário → negócios a até 5 km, do mais perto ao mais longe.
 * - GPS negado → todos os negócios do bairro do usuário (cadastro, ou a escolha do visitante).
 * - Outro bairro escolhido no seletor → todos os negócios daquele bairro, sem raio.
 */
export interface BairroValue {
  /** Lista fechada do seletor: bairros com negócios + o bairro do usuário (mesmo sem negócios). */
  bairros: BairroResponse[]
  /** Bairro selecionado agora. */
  nome: string
  /** Dados do bairro selecionado, quando a lista já carregou. */
  atual: BairroResponse | null
  /** Troca o bairro. Logado: só consulta (não altera o cadastro). Visitante: fica salvo no navegador. */
  selecionar: (nome: string) => void
  /**
   * Bairro "de casa": o do cadastro (logado), o mais próximo do GPS (visitante com GPS) ou o
   * escolhido pelo visitante. null enquanto não se sabe.
   */
  bairroDoUsuario: string | null
  /** Posição do GPS; só em memória, nunca salva. */
  gps: Coordenada | null
  statusGps: StatusGps
  /** Pede o GPS de novo e volta ao bairro "de casa" (botão "Minha localização" do mapa). */
  localizar: () => void
  /** 'raio' = GPS liberado e bairro do usuário selecionado; 'bairro' = os outros casos. */
  modo: 'raio' | 'bairro'
  /** Pronto para a busca: `getNegocios({ ...filtros, size })`. */
  filtros: Pick<NegocioFiltros, 'bairro' | 'lat' | 'lng' | 'raio'>
  /** Onde centralizar o mapa: o GPS no modo raio, senão o centro do bairro, senão Mossoró. */
  centro: Coordenada
  /** Visitante sem GPS e sem bairro escolhido: mostrar o aviso que pergunta cidade e bairro. */
  precisaEscolherBairro: boolean
}

export const BairroContext = createContext<BairroValue | null>(null)

const CHAVE = 'bairro.selecionado'
const PADRAO = 'Centro'

function lerEscolhaVisitante(): string | null {
  try {
    return window.localStorage.getItem(CHAVE)
  } catch {
    return null
  }
}

function maisProximo(bairros: BairroResponse[], ponto: Coordenada): string | null {
  let melhor: { nome: string; distancia: number } | null = null
  for (const b of bairros) {
    const distancia = distanciaMetros(ponto, b)
    if (!melhor || distancia < melhor.distancia) melhor = { nome: b.nome, distancia }
  }
  return melhor?.nome ?? null
}

export function BairroProvider({ children }: { children: ReactNode }) {
  const { sessao, usuario } = useAuth()
  const { status: statusGps, posicao: gps, atualizar } = useLocalizacao()
  const [lista, setLista] = useState<BairroResponse[]>([])
  const [escolhaVisitante, setEscolhaVisitante] = useState<string | null>(lerEscolhaVisitante)
  // A escolha da sessão vale só para quem a fez: ao entrar ou sair, volta ao bairro "de casa".
  const [selecao, setSelecao] = useState<{ dono: string | null; nome: string } | null>(null)

  useEffect(() => {
    getBairros().then(setLista, () => setLista([]))
  }, [])

  const dono = sessao?.sub ?? null
  const selecionado = selecao && selecao.dono === dono ? selecao.nome : null

  const bairroDoUsuario = sessao
    ? (usuario?.bairro ?? null)
    : gps
      ? maisProximo(lista, gps)
      : escolhaVisitante

  const selecionar = useCallback(
    (novo: string) => {
      setSelecao({ dono, nome: novo })
      if (dono) return
      setEscolhaVisitante(novo)
      try {
        window.localStorage.setItem(CHAVE, novo)
      } catch {
        // sem localStorage: a escolha vale só nesta sessão
      }
    },
    [dono],
  )

  const localizar = useCallback(() => {
    setSelecao(null)
    atualizar()
  }, [atualizar])

  const valor = useMemo<BairroValue>(() => {
    const nome = selecionado ?? bairroDoUsuario ?? PADRAO
    const bairros =
      bairroDoUsuario && !lista.some((b) => b.nome === bairroDoUsuario)
        ? [
            ...lista,
            {
              nome: bairroDoUsuario,
              cidade: usuario?.cidade ?? 'Mossoró',
              uf: usuario?.uf ?? 'RN',
              ...CENTRO_MOSSORO,
            },
          ]
        : lista
    const atual = bairros.find((b) => b.nome === nome) ?? null
    const modo = gps && bairroDoUsuario && nome === bairroDoUsuario ? 'raio' : 'bairro'
    const filtros =
      modo === 'raio' && gps
        ? { lat: gps.latitude, lng: gps.longitude, raio: RAIO_PADRAO_METROS }
        : { bairro: nome, lat: gps?.latitude, lng: gps?.longitude }
    const centro = modo === 'raio' && gps ? gps : atual ? { latitude: atual.latitude, longitude: atual.longitude } : CENTRO_MOSSORO
    const precisaEscolherBairro =
      !sessao && (statusGps === 'negado' || statusGps === 'indisponivel') && !escolhaVisitante && !selecionado
    return {
      bairros,
      nome,
      atual,
      selecionar,
      bairroDoUsuario,
      gps,
      statusGps,
      localizar,
      modo,
      filtros,
      centro,
      precisaEscolherBairro,
    }
  }, [lista, selecionado, bairroDoUsuario, usuario, gps, statusGps, sessao, escolhaVisitante, selecionar, localizar])

  return <BairroContext.Provider value={valor}>{children}</BairroContext.Provider>
}

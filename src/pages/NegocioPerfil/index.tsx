import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useBairro } from '@/hooks/useBairro'
import { getProblem } from '@/lib/problem'
import { PATHS } from '@/routes/paths'
import { formatarDistancia } from '@/utils/format'
import { getSessao } from '@/services/auth.service'
import { getAvisos } from '@/services/avisos.service'
import { deixarDeSeguirNegocio, getNegocio, reivindicarNegocio, seguirNegocio } from '@/services/negocios.service'
import { getOfertas } from '@/services/ofertas.service'
import type { AvisoResponse, CategoriaNegocio, NegocioResponse, OfertaResponse } from '@/types'
import { distanciaMetros } from '@/utils/geo'
import PostarAvisoModal from './components/PostarAvisoModal'

const CATEGORIAS: Record<CategoriaNegocio, string> = {
  HORTIFRUTI: 'Hortifruti',
  MERCADO: 'Mercado',
  SERVICOS: 'Serviços',
  PADARIA: 'Padaria',
  OUTRO: 'Outro',
}

/** Data de hoje (local) em yyyy-MM-dd, para comparar com `validade`. */
function hojeISO() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function tempoRelativo(criadoEm: string) {
  const minutos = Math.max(0, Math.round((Date.now() - new Date(criadoEm).getTime()) / 60_000))
  if (minutos < 1) return 'agora'
  if (minutos < 60) return `há ${minutos} min`
  if (minutos < 24 * 60) return `há ${Math.floor(minutos / 60)}h`
  const dias = Math.floor(minutos / (24 * 60))
  return dias === 1 ? 'há 1 dia' : `há ${dias} dias`
}

function formatarPreco({ preco, unidade }: OfertaResponse) {
  if (preco === 0) return '—'
  return `R$ ${preco.toFixed(2).replace('.', ',')}${unidade ? `/${unidade}` : ''}`
}

const confirmado = (a: AvisoResponse) => a.votosUtil >= 5 && a.votosUtil > a.votosNaoUtil

export default function NegocioPerfilPage() {
  const { id } = useParams()
  const numero = Number(id)
  if (!Number.isInteger(numero) || numero <= 0) {
    return <p className="px-6 py-10 text-texto-secundario sm:px-16">Negócio não encontrado.</p>
  }
  return <Perfil key={id} id={numero} />
}

function Perfil({ id }: { id: number }) {
  const navigate = useNavigate()
  const irParaLogin = () => navigate(PATHS.login, { state: { from: PATHS.negocio(id) } })
  const logado = getSessao() !== null
  const [negocio, setNegocio] = useState<NegocioResponse | null>(null)
  const [ofertas, setOfertas] = useState<OfertaResponse[]>([])
  const [avisos, setAvisos] = useState<AvisoResponse[]>([])
  const [erro, setErro] = useState('')
  const { gps } = useBairro()
  const [erroSeguir, setErroSeguir] = useState('')
  const [salvandoSeguir, setSalvandoSeguir] = useState(false)
  const [postando, setPostando] = useState(false)
  const [pedidoEnviado, setPedidoEnviado] = useState(false)
  const [erroPedido, setErroPedido] = useState('')

  const carregar = useCallback(async () => {
    try {
      const n = await getNegocio(id)
      const hoje = hojeISO()
      const [a, o] = await Promise.all([getAvisos(id), n.donoId !== null ? getOfertas(id) : Promise.resolve([])])
      setNegocio(n)
      setAvisos(a)
      setOfertas(o.filter((x) => x.validade === null || x.validade >= hoje))
    } catch (err) {
      setErro(getProblem(err).detail)
    }
  }, [id])

  useEffect(() => {
    carregar()
  }, [carregar])

  async function reivindicar() {
    if (!logado) return irParaLogin()
    try {
      await reivindicarNegocio(id)
      setPedidoEnviado(true)
    } catch (err) {
      setErroPedido(getProblem(err).detail)
    }
  }

  async function alternarSeguir() {
    if (!logado) return irParaLogin()
    if (!negocio) return
    setSalvandoSeguir(true)
    setErroSeguir('')
    try {
      if (negocio.seguindo) await deixarDeSeguirNegocio(id)
      else await seguirNegocio(id)
      setNegocio({ ...negocio, seguindo: !negocio.seguindo })
    } catch (err) {
      // 422: o dono não pode seguir o próprio negócio.
      setErroSeguir(getProblem(err).detail)
    } finally {
      setSalvandoSeguir(false)
    }
  }

  if (!negocio) return <p className="px-6 py-10 text-texto-secundario sm:px-16">{erro || 'Carregando...'}</p>

  const temDono = negocio.donoId !== null
  const seguindo = negocio.seguindo === true
  const metros =
    gps && negocio.latitude != null && negocio.longitude != null
      ? distanciaMetros(gps, { latitude: negocio.latitude, longitude: negocio.longitude })
      : null
  const distancia = formatarDistancia(metros)
  const endereco = [
    CATEGORIAS[negocio.categoria],
    `${negocio.logradouro ?? 'Endereço não informado'}, ${negocio.numero} — ${negocio.bairro}`,
    temDono ? distancia && `${distancia} de você` : 'citado por vizinhos',
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <main className="pb-16 font-corpo">
      {/* Hero */}
      {temDono ? (
        <section className="relative flex flex-col gap-5 bg-fundo-hero px-6 py-8 sm:min-h-[220px] sm:flex-row sm:items-center sm:justify-between sm:px-16 sm:py-0">
          <div>
            <h1 className="font-display text-[28px] leading-9 font-black sm:text-[34px] sm:leading-[44px]">{negocio.nome}</h1>
            <p className="mt-1 leading-[22px] text-texto-medio">{endereco}</p>
            <span className="mt-3 inline-block w-[180px] rounded-md bg-primaria px-2.5 py-1.5 text-xs font-semibold text-fundo">
              ✓ PERFIL VERIFICADO
            </span>
          </div>
          <button
            onClick={() => void alternarSeguir()}
            disabled={salvandoSeguir}
            aria-pressed={seguindo}
            className="h-12 w-[140px] shrink-0 cursor-pointer rounded-card bg-primaria text-[15px] font-semibold text-fundo transition hover:brightness-110 active:scale-[0.99]"
          >
            {seguindo ? '✓ Seguindo' : '+ Seguir'}
          </button>
          {erroSeguir && (
            <p role="alert" className="max-w-xs text-xs text-perigo sm:absolute sm:right-16 sm:bottom-6">
              {erroSeguir}
            </p>
          )}
        </section>
      ) : (
        <section className="border-2 border-[#bfbaad] bg-[#e5e5e0] px-6 py-8 sm:h-[180px] sm:px-16 sm:pt-[38px] sm:pb-0">
          <h1 className="font-display text-[28px] leading-9 font-black sm:text-[32px] sm:leading-[39px]">{negocio.nome}</h1>
          <p className="mt-[9px] leading-[19px] text-texto-medio">{endereco}</p>
          <span className="mt-[15px] inline-block max-w-full rounded-md border-[1.5px] border-texto-suave bg-superficie px-2.5 py-[5px] text-xs font-semibold text-texto-medio">
            ○ PERFIL AINDA NÃO REIVINDICADO
          </span>
        </section>
      )}

      <div className="px-6 sm:px-16">
        {/* Faixa de reivindicação (só sem dono) */}
        {!temDono && (
          <section className="mt-8 flex min-h-[108px] flex-col gap-4 rounded-xl bg-primaria px-6 py-6 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <div className="self-start">
              <h2 className="font-display text-[19px] leading-[23px] font-black text-white">Esse negócio é seu?</h2>
              <p className="mt-2 text-sm text-[#d8eae5]">
                Reivindique o perfil pra responder aos vizinhos e cadastrar suas próprias promoções.
              </p>
              {erroPedido && <p className="mt-2 text-sm font-semibold text-destaque">{erroPedido}</p>}
            </div>
            {pedidoEnviado ? (
              <p className="font-semibold text-white">✓ Pedido enviado — aguardando aprovação</p>
            ) : (
              <button
                onClick={reivindicar}
                className="h-[52px] w-full shrink-0 cursor-pointer rounded-card bg-destaque sm:w-[220px] text-[15px] font-semibold transition hover:brightness-95 active:scale-[0.99]"
              >
                Reivindicar perfil
              </button>
            )}
          </section>
        )}

        {/* Promoções ativas e catálogo (só com dono) */}
        {temDono && (
          <>
            <h2 className="mt-10 font-display text-2xl leading-7 font-black">Promoções ativas</h2>
            {ofertas.length === 0 ? (
              <p className="mt-5 text-sm text-texto-secundario">Nenhuma promoção ativa.</p>
            ) : (
              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
                {ofertas.map((o) => (
                  <div key={o.id} className="min-h-[140px] overflow-hidden rounded-card border-t-[6px] border-destaque bg-superficie px-6 pt-[22px] pb-4 shadow-sm">
                    <p className="text-[17px] leading-5 font-semibold">{o.nome}</p>
                    <p className="mt-2.5 text-sm leading-[22px] text-texto-medio">{o.descricao}</p>
                    <p className="mt-3 font-display text-xl leading-7 font-black text-primaria">{formatarPreco(o)}</p>
                  </div>
                ))}
              </div>
            )}

            {negocio.catalogo && negocio.catalogo.length > 0 && (
              <>
                <h2 className="mt-[46px] font-display text-2xl leading-7 font-black">Catálogo</h2>
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
                  {negocio.catalogo.map((item) => (
                    <div key={item} className="flex min-h-14 items-center rounded-input border border-borda-suave bg-superficie px-4 text-sm">
                      {item}
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {/* Avisos da comunidade */}
        <div className={`flex flex-wrap items-center justify-between gap-3 ${temDono ? 'mt-[42px]' : 'mt-9'}`}>
          <h2 className="font-display text-2xl leading-7 font-black">O que a comunidade disse</h2>
          {temDono && (
            <button
              onClick={() => (logado ? setPostando(true) : irParaLogin())}
              className="h-9 w-[176px] shrink-0 cursor-pointer rounded-input bg-primaria font-rotulo text-[13px] font-semibold text-white transition hover:brightness-110 active:scale-[0.99]"
            >
              + Postar um aviso
            </button>
          )}
        </div>
        <div className={`space-y-3 ${temDono ? 'mt-4' : 'mt-5'}`}>
          {avisos.length === 0 && <p className="text-sm text-texto-secundario">Nenhum aviso ainda.</p>}
          {avisos.map((a) => (
            <div key={a.id} className="flex min-h-[130px] flex-col items-start justify-between gap-4 rounded-card border-l-[6px] border-primaria bg-superficie pt-6 pr-5 pb-5 pl-5 shadow-sm sm:flex-row sm:pt-8 sm:pr-[26px] sm:pl-6">
              <div>
                <p className="leading-[22px] text-texto-medio">“{a.texto}”</p>
                <p className="mt-4 text-[13px] sm:mt-[38px] leading-[18px] text-texto-secundario">
                  postado por um vizinho · {tempoRelativo(a.criadoEm)}
                </p>
              </div>
              {confirmado(a) && <Carimbo vizinhos={a.votosUtil} />}
            </div>
          ))}
        </div>
      </div>

      {postando && (
        <PostarAvisoModal
          negocioId={negocio.id}
          negocioNome={negocio.nome}
          onClose={() => setPostando(false)}
          onSaved={() => {
            setPostando(false)
            carregar()
          }}
        />
      )}
    </main>
  )
}

function Carimbo({ vizinhos }: { vizinhos: number }) {
  return (
    <div className="-mt-0.5 flex h-[73px] w-[174px] shrink-0 rotate-[6deg] flex-col items-center justify-center rounded-lg border-[2.5px] border-perigo font-carimbo text-perigo">
      <span className="text-sm leading-5">CONFIRMADO</span>
      <span className="text-[10px]">por {vizinhos} vizinhos</span>
    </div>
  )
}

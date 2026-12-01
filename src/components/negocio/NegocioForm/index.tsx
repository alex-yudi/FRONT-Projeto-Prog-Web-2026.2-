import { useEffect, useRef, useState, type FormEvent } from 'react'
import MapaPino from '@/components/negocio/MapaPino'
import { Campo, Input, Textarea } from '@/components/ui/Campo'
import { getProblem } from '@/lib/problem'
import { resolverCep } from '@/services/localizacao.service'
import type { CategoriaNegocio, EnderecoResolvido, NegocioRequest } from '@/types'
import { mascararCep, somenteDigitos } from '@/utils/format'

const CATEGORIAS: { valor: CategoriaNegocio; rotulo: string; largura: string }[] = [
  { valor: 'HORTIFRUTI', rotulo: 'Hortifruti', largura: 'w-[112px]' },
  { valor: 'MERCADO', rotulo: 'Mercado', largura: 'w-[100px]' },
  { valor: 'SERVICOS', rotulo: 'Serviços', largura: 'w-[96px]' },
  { valor: 'PADARIA', rotulo: 'Padaria', largura: 'w-[96px]' },
  { valor: 'OUTRO', rotulo: 'Outro', largura: 'w-[80px]' },
]

interface Props {
  inicial: NegocioRequest
  textoBotao: string
  onSubmit: (dados: NegocioRequest) => Promise<void>
}

export default function NegocioForm({ inicial, textoBotao, onSubmit }: Props) {
  const [form, setForm] = useState<NegocioRequest>({ ...inicial, cep: mascararCep(inicial.cep) })
  const [erros, setErros] = useState<Record<string, string>>({})
  const [erroGeral, setErroGeral] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [endereco, setEndereco] = useState<EnderecoResolvido | null>(null)
  const [erroCep, setErroCep] = useState('')
  const [buscandoCep, setBuscandoCep] = useState(false)
  // true depois que a pessoa arrasta o pino: a partir daí o CEP/número não o movem mais.
  const moveuPino = useRef(false)

  const cepDigitos = somenteDigitos(form.cep)
  const cepInicial = somenteDigitos(inicial.cep)
  const cepMudou = cepInicial !== '' && cepDigitos.length === 8 && cepDigitos !== cepInicial
  const temPino = form.latitude != null && form.longitude != null

  // CEP completo → rua, bairro, cidade e posição sugerida para o pino.
  useEffect(() => {
    if (cepDigitos.length !== 8) {
      setEndereco(null)
      setErroCep('')
      return
    }
    let ativo = true
    const t = setTimeout(() => {
      setBuscandoCep(true)
      resolverCep(cepDigitos, form.numero.trim() || undefined)
        .then((e) => {
          if (!ativo) return
          setEndereco(e)
          setErroCep('')
          // Na edição, o pino salvo só é substituído se o CEP mudou.
          const mudouCep = cepDigitos !== cepInicial
          if (!moveuPino.current && (mudouCep || inicial.latitude == null || inicial.longitude == null)) {
            setForm((f) => ({ ...f, latitude: e.latitude, longitude: e.longitude }))
          }
        })
        .catch((err) => {
          if (!ativo) return
          setEndereco(null)
          setErroCep(getProblem(err).detail)
        })
        .finally(() => ativo && setBuscandoCep(false))
    }, 400)
    return () => {
      ativo = false
      clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cepDigitos, form.numero])

  function alterar(campo: keyof NegocioRequest, valor: string) {
    setForm({ ...form, [campo]: valor })
    const { [campo]: _corrigido, ...restantes } = erros
    setErros(restantes)
    if (Object.keys(restantes).length === 0) setErroGeral('')
  }

  function moverPino(latitude: number, longitude: number) {
    moveuPino.current = true
    setForm((f) => ({ ...f, latitude, longitude }))
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (enviando) return
    if (!temPino) {
      setErroGeral('Informe o CEP para posicionar o pino do negócio no mapa.')
      return
    }
    setEnviando(true)
    try {
      // `catalogo` sempre vai com a lista atual: salvar sem ele apaga o catálogo.
      await onSubmit({ ...form, cep: cepDigitos, catalogo: form.catalogo ?? [] })
    } catch (err) {
      const problema = getProblem(err)
      setErros(problema.erros ?? {})
      setErroGeral(problema.detail)
      setEnviando(false)
    }
  }

  return (
    <form onSubmit={enviar}>
      {erroGeral && <p className="mt-4 rounded-input bg-alerta-fundo p-3 text-sm text-perigo">{erroGeral}</p>}

      <div className="mt-[46px] flex h-[120px] items-center justify-center rounded-card border-[1.5px] border-borda bg-superficie text-[15px] text-texto-suave">
        📷 Adicionar foto do negócio
      </div>

      <Campo rotulo="Nome do negócio" erro={erros.nome} className="mt-7">
        <Input placeholder="Ex: Quitanda do Zé" value={form.nome} onChange={(e) => alterar('nome', e.target.value)} />
      </Campo>

      <Campo rotulo="Categoria" className="mt-4">
        <div className="flex flex-wrap gap-3">
          {CATEGORIAS.map((c) => (
            <button
              key={c.valor}
              type="button"
              onClick={() => alterar('categoria', c.valor)}
              className={`h-9 ${c.largura} cursor-pointer rounded-pilula px-4 text-left text-[13px] font-semibold transition ${
                form.categoria === c.valor ? 'bg-primaria text-white' : 'border-[1.5px] border-borda bg-superficie hover:border-primaria'
              }`}
            >
              {c.rotulo}
            </button>
          ))}
        </div>
      </Campo>

      <div className="mt-[26px] grid grid-cols-2 gap-10">
        <Campo rotulo="CEP" erro={erros.cep}>
          <Input placeholder="00000-000" inputMode="numeric" value={form.cep} onChange={(e) => alterar('cep', mascararCep(e.target.value))} />
        </Campo>
        <Campo rotulo="Número" erro={erros.numero}>
          <Input placeholder="123" value={form.numero} onChange={(e) => alterar('numero', e.target.value)} />
        </Campo>
      </div>

      {buscandoCep && <p className="mt-2 text-xs text-texto-secundario">Buscando endereço…</p>}
      {erroCep && <p role="alert" className="mt-2 text-xs text-perigo">{erroCep}</p>}
      {endereco && (
        <p className="mt-3 rounded-input bg-superficie p-3 text-[13px] text-texto" data-testid="endereco-resolvido">
          📍 {[endereco.logradouro, endereco.bairro].filter(Boolean).join(', ')} — {endereco.cidade}/{endereco.uf}
        </p>
      )}

      {temPino && (
        <div className="mt-4">
          <p className="mb-2 text-[13px] font-semibold text-texto">Posição no mapa</p>
          {endereco?.coordenadaAproximada && !moveuPino.current && (
            <p role="status" className="mb-2 rounded-input bg-alerta-fundo p-3 text-[13px] text-perigo">
              Não achamos a rua exata, arraste o pino até o negócio.
            </p>
          )}
          {cepMudou && (
            <p role="status" className="mb-2 rounded-input bg-alerta-fundo p-3 text-[13px] text-perigo">
              O endereço mudou, confira o pino.
            </p>
          )}
          <MapaPino latitude={form.latitude as number} longitude={form.longitude as number} onChange={moverPino} />
          <p className="mt-1 text-xs text-texto-secundario">Arraste o pino ou clique no mapa para ajustar.</p>
        </div>
      )}

      <Campo rotulo="Descrição curta" erro={erros.descricao} className="mt-4">
        <Textarea
          placeholder="Ex: hortifruti de bairro com produtos fresquinhos todo dia, direto da feira."
          value={form.descricao}
          onChange={(e) => alterar('descricao', e.target.value)}
        />
      </Campo>

      <Catalogo
        itens={form.catalogo ?? []}
        erro={Object.entries(erros).find(([campo]) => campo.startsWith('catalogo'))?.[1]}
        onChange={(catalogo) => setForm((f) => ({ ...f, catalogo }))}
      />

      <button
        type="submit"
        disabled={enviando}
        className="mt-7 h-[52px] w-full cursor-pointer rounded-card bg-primaria font-semibold text-white transition hover:brightness-110 active:scale-[0.99] disabled:cursor-wait disabled:opacity-70"
      >
        {enviando ? 'Salvando…' : textoBotao}
      </button>
    </form>
  )
}

const MAXIMO_ITENS = 30
const MAXIMO_CARACTERES = 60

interface CatalogoProps {
  itens: string[]
  erro?: string
  onChange: (itens: string[]) => void
}

function Catalogo({ itens, erro, onChange }: CatalogoProps) {
  const [novo, setNovo] = useState('')
  const [aviso, setAviso] = useState('')
  const cheio = itens.length >= MAXIMO_ITENS

  function adicionar() {
    const item = novo.trim()
    if (!item) return
    if (itens.some((i) => i.toLocaleLowerCase('pt-BR') === item.toLocaleLowerCase('pt-BR'))) {
      setAviso(`"${item}" já está no catálogo.`)
      return
    }
    onChange([...itens, item])
    setNovo('')
    setAviso('')
  }

  return (
    <Campo rotulo={`Catálogo (opcional) · ${itens.length}/${MAXIMO_ITENS}`} erro={aviso || erro} className="mt-4">
      <div className="flex gap-3">
        <Input
          placeholder={cheio ? 'Limite de itens atingido' : 'Ex: Alface crespa'}
          aria-label="Novo item do catálogo"
          maxLength={MAXIMO_CARACTERES}
          disabled={cheio}
          value={novo}
          onChange={(e) => {
            setNovo(e.target.value)
            setAviso('')
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              adicionar()
            }
          }}
        />
        <button
          type="button"
          onClick={adicionar}
          disabled={cheio || !novo.trim()}
          className="h-11 shrink-0 cursor-pointer rounded-input bg-primaria px-5 text-sm font-semibold text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Adicionar
        </button>
      </div>
      {itens.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Itens do catálogo">
          {itens.map((item) => (
            <li key={item} className="flex h-9 items-center gap-2 rounded-pilula border-[1.5px] border-borda bg-superficie pr-1.5 pl-4 text-[13px]">
              {item}
              <button
                type="button"
                onClick={() => onChange(itens.filter((i) => i !== item))}
                aria-label={`Remover ${item}`}
                className="flex size-6 cursor-pointer items-center justify-center rounded-full text-texto-secundario transition hover:bg-alerta-fundo hover:text-perigo"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </Campo>
  )
}

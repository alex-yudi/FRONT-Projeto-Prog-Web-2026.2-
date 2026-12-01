import { useEffect, useState } from 'react'
import { getProblem } from '@/lib/problem'
import { resolverCep } from '@/services/localizacao.service'
import { somenteDigitos } from '@/utils/format'

interface Props {
  cep: string
  /** Mostrado enquanto o CEP não é resolvido (ex.: dados já salvos na conta). */
  inicial?: { bairro: string | null; cidade: string | null; uf?: string | null }
}

/** Cidade e bairro do CEP, somente leitura: vêm da API quando o CEP está completo. */
export default function LocalDoCep({ cep, inicial }: Props) {
  const digitos = somenteDigitos(cep)
  const [local, setLocal] = useState<{ bairro: string; cidade: string; uf: string } | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    if (digitos.length !== 8) {
      setLocal(null)
      setErro('')
      return
    }
    let ativo = true
    const t = setTimeout(() => {
      resolverCep(digitos)
        .then((e) => {
          if (!ativo) return
          setLocal({ bairro: e.bairro, cidade: e.cidade, uf: e.uf })
          setErro('')
        })
        .catch((err) => {
          if (!ativo) return
          setLocal(null)
          setErro(getProblem(err).detail)
        })
    }, 400)
    return () => {
      ativo = false
      clearTimeout(t)
    }
  }, [digitos])

  const mostrar = local ?? (digitos.length === 8 && inicial?.bairro && inicial.cidade ? { ...inicial, bairro: inicial.bairro, cidade: inicial.cidade } : null)

  if (erro) return <p role="alert" className="-mt-2 font-corpo text-xs text-perigo">{erro}</p>
  if (!mostrar) return null
  return (
    <div className="grid grid-cols-2 gap-4" aria-label="Cidade e bairro do CEP">
      <label className="flex flex-col gap-1 font-rotulo text-xs font-semibold text-texto">
        Cidade
        <input readOnly value={mostrar.cidade} className="h-10 rounded-card border-[1.5px] border-borda bg-fundo-claro px-3 font-corpo text-sm text-texto-medio" />
      </label>
      <label className="flex flex-col gap-1 font-rotulo text-xs font-semibold text-texto">
        Bairro
        <input readOnly value={mostrar.bairro} className="h-10 rounded-card border-[1.5px] border-borda bg-fundo-claro px-3 font-corpo text-sm text-texto-medio" />
      </label>
    </div>
  )
}

import { useState } from 'react'
import { useBairro } from '@/hooks/useBairro'

const CIDADES = ['Mossoró'] as const

/**
 * Visitante sem GPS e sem bairro escolhido: pergunta cidade (por enquanto só Mossoró) e bairro.
 * Ao escolher o bairro chama `selecionar(nome)`, que fica salvo no navegador.
 */
export default function EscolherBairro() {
  const { bairros, selecionar } = useBairro()
  const [cidade, setCidade] = useState<string>(CIDADES[0])
  const doMunicipio = bairros.filter((b) => b.cidade === cidade)

  return (
    <div role="region" aria-label="Escolha seu bairro" className="rounded-card border border-borda bg-superficie p-4 shadow-card">
      <p className="font-rotulo text-sm font-bold text-texto">📍 Onde você está?</p>
      <p className="mt-1 font-corpo text-xs text-texto-secundario">
        Sem acesso à sua localização, mostramos os negócios do bairro que você escolher.
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 font-rotulo text-xs font-semibold text-texto">
          Cidade
          <select
            value={cidade}
            onChange={(e) => setCidade(e.target.value)}
            className="h-10 rounded-card border-[1.5px] border-borda bg-superficie px-3 font-corpo text-sm text-texto"
          >
            {CIDADES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 font-rotulo text-xs font-semibold text-texto">
          Bairro
          <select
            defaultValue=""
            onChange={(e) => e.target.value && selecionar(e.target.value)}
            className="h-10 rounded-card border-[1.5px] border-borda bg-superficie px-3 font-corpo text-sm text-texto"
          >
            <option value="" disabled>
              Escolha o bairro
            </option>
            {doMunicipio.map((b) => (
              <option key={b.nome} value={b.nome}>
                {b.nome}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  )
}

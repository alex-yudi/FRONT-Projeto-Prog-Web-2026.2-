import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react'
import { foiCancelada } from '@/lib/http'
import { getProblem, type ProblemDetail } from '@/lib/problem'

interface Estado<T> {
  data: T | null
  carregando: boolean
  erro: ProblemDetail | null
}

/**
 * Executa uma chamada assíncrona (normalmente um service) e acompanha o estado.
 * - `fn` recebe um `AbortSignal`: repasse aos services para que a requisição seja cancelada na rede
 *   quando `deps` muda, ao recarregar ou quando a tela é desmontada.
 * - Roda de novo quando `deps` muda (os dados antigos são descartados).
 * - `recarregar()` busca de novo mantendo os dados atuais na tela até a resposta chegar.
 */
export function useAsync<T>(fn: (signal: AbortSignal) => Promise<T>, deps: DependencyList) {
  const [estado, setEstado] = useState<Estado<T>>({ data: null, carregando: true, erro: null })
  const [tick, setTick] = useState(0)
  const chaveAnterior = useRef('')

  useEffect(() => {
    const controle = new AbortController()
    const chave = JSON.stringify(deps)
    const mudou = chave !== chaveAnterior.current
    chaveAnterior.current = chave

    setEstado((atual) => ({ data: mudou ? null : atual.data, carregando: true, erro: null }))
    fn(controle.signal).then(
      (data) => {
        if (!controle.signal.aborted) setEstado({ data, carregando: false, erro: null })
      },
      (erro: unknown) => {
        if (controle.signal.aborted || foiCancelada(erro)) return
        setEstado((atual) => ({ data: atual.data, carregando: false, erro: getProblem(erro) }))
      },
    )
    return () => controle.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])

  const recarregar = useCallback(() => setTick((t) => t + 1), [])
  return { ...estado, recarregar }
}

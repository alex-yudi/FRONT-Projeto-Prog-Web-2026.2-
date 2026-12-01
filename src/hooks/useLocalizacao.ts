import { useCallback, useEffect, useState } from 'react'
import type { Coordenada } from '@/utils/geo'

export type StatusGps = 'pedindo' | 'permitido' | 'negado' | 'indisponivel'

const suportado = typeof navigator !== 'undefined' && 'geolocation' in navigator

/**
 * Pede a posição do usuário ao abrir o app (o navegador mostra a permissão) e de novo quando
 * `atualizar` é chamado. A posição fica só em memória e nunca vai para o back, a não ser como
 * `lat`/`lng` de uma busca.
 */
export function useLocalizacao(): { status: StatusGps; posicao: Coordenada | null; atualizar: () => void } {
  const [status, setStatus] = useState<StatusGps>(suportado ? 'pedindo' : 'indisponivel')
  const [posicao, setPosicao] = useState<Coordenada | null>(null)

  const pedir = useCallback((precisa: boolean) => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPosicao({ latitude: coords.latitude, longitude: coords.longitude })
        setStatus('permitido')
      },
      (erro) => setStatus(erro.code === erro.PERMISSION_DENIED ? 'negado' : 'indisponivel'),
      // No desktop a localização vem da rede e pode levar mais de 10 s.
      { enableHighAccuracy: precisa, timeout: 20_000, maximumAge: precisa ? 0 : 5 * 60_000 },
    )
  }, [])

  useEffect(() => {
    if (suportado) pedir(false)
  }, [pedir])

  const atualizar = useCallback(() => {
    if (!suportado) return
    setStatus('pedindo')
    pedir(true)
  }, [pedir])

  // Uma nova tentativa que falha não apaga a posição que já se tinha.
  return { status: posicao && status !== 'pedindo' ? 'permitido' : status, posicao, atualizar }
}

import { useEffect, useState } from 'react'
import type { Coordenada } from '@/utils/geo'

export type StatusGps = 'pedindo' | 'permitido' | 'negado' | 'indisponivel'

/**
 * Pede a posição do usuário uma vez (o navegador mostra a permissão). A posição fica só em
 * memória e nunca vai para o back, a não ser como `lat`/`lng` de uma busca.
 */
export function useLocalizacao(): { status: StatusGps; posicao: Coordenada | null } {
  const suportado = typeof navigator !== 'undefined' && 'geolocation' in navigator
  const [status, setStatus] = useState<StatusGps>(suportado ? 'pedindo' : 'indisponivel')
  const [posicao, setPosicao] = useState<Coordenada | null>(null)

  useEffect(() => {
    if (!suportado) return
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPosicao({ latitude: coords.latitude, longitude: coords.longitude })
        setStatus('permitido')
      },
      (erro) => setStatus(erro.code === erro.PERMISSION_DENIED ? 'negado' : 'indisponivel'),
      { timeout: 10_000, maximumAge: 5 * 60_000 },
    )
  }, [suportado])

  return { status, posicao }
}

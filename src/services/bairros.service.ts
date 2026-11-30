import { api } from '@/lib/http'
import type { BairroResponse } from '@/types'

/** GET /negocios/bairros — bairros que têm negócios, com o centro de cada um (seletor de bairro). */
export const getBairros = (cidade?: string) => api.get<BairroResponse[]>('/negocios/bairros', { cidade })

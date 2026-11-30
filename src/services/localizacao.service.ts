import { api } from '@/lib/http'
import type { EnderecoResolvido } from '@/types'

/**
 * GET /localizacao/cep/:cep — rua, bairro, cidade e a coordenada sugerida para o pino (público).
 * CEP inexistente ou de cidade não atendida: 422. `coordenadaAproximada` = rua não achada no mapa.
 */
export const resolverCep = (cep: string, numero?: string) =>
  api.get<EnderecoResolvido>(`/localizacao/cep/${cep.replace(/\D/g, '')}`, { numero })

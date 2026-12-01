import { api } from '@/lib/http'
import type {
  NegocioFiltros,
  NegocioMetricas,
  NegocioRequest,
  NegocioResponse,
  ReivindicacaoRequest,
  ReivindicacaoResponse,
} from '@/types'

/**
 * GET /negocios — paginado. Use os `filtros` do `useBairro()`: com `raio` traz os negócios perto do
 * GPS (ignora o bairro); com `lat`/`lng` preenche `distanciaMetros`. `q` busca no nome e na descrição.
 */
export const getNegocios = (filtros?: NegocioFiltros, signal?: AbortSignal) =>
  api.get<NegocioResponse[]>('/negocios', filtros, signal)

/** GET /negocios/:id — conta uma visualização (exceto para o dono); com login, traz `seguindo`. */
export const getNegocio = (id: number) => api.get<NegocioResponse>(`/negocios/${id}`)

/** PUT /negocios/:id/seguidores/me — idempotente. O dono não pode seguir o próprio negócio (422). */
export const seguirNegocio = (id: number) => api.put<void>(`/negocios/${id}/seguidores/me`)

/** DELETE /negocios/:id/seguidores/me — idempotente. */
export const deixarDeSeguirNegocio = (id: number) => api.delete(`/negocios/${id}/seguidores/me`)

/**
 * POST /negocios — usuário comum vira dono; ADMIN cria sem dono. Rua, bairro e cidade vêm do CEP;
 * `latitude`/`longitude` são o pino confirmado no mapa (obrigatórios). No PUT, sem `catalogo` a lista é apagada.
 */
export const criarNegocio = (dados: NegocioRequest) => api.post<NegocioResponse>('/negocios', dados)

export const atualizarNegocio = (id: number, dados: NegocioRequest) =>
  api.put<NegocioResponse>(`/negocios/${id}`, dados)

/** DELETE /negocios/:id — sem volta; apaga também ofertas e avisos. */
export const excluirNegocio = (id: number) => api.delete(`/negocios/${id}`)

export const reivindicarNegocio = (id: number, dados?: ReivindicacaoRequest) =>
  api.post<ReivindicacaoResponse>(`/negocios/${id}/reivindicacoes`, dados ?? {})

/** GET /negocios/:id/metricas — números do Painel (só o dono ou ADMIN). */
export const getMetricasNegocio = (id: number) => api.get<NegocioMetricas>(`/negocios/${id}/metricas`)

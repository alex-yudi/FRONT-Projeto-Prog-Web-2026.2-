import { api } from '@/lib/http'
import type { OfertaRequest, OfertaResponse } from '@/types'

const base = (negocioId: number) => `/negocios/${negocioId}/ofertas`

/** GET — sem paginação; inclui as vencidas (filtre por `validade` para "ativas"). */
export const getOfertas = (negocioId: number, signal?: AbortSignal) =>
  api.get<OfertaResponse[]>(base(negocioId), undefined, signal)

export const getOferta = (negocioId: number, ofertaId: number) =>
  api.get<OfertaResponse>(`${base(negocioId)}/${ofertaId}`)

export const criarOferta = (negocioId: number, dados: OfertaRequest) =>
  api.post<OfertaResponse>(base(negocioId), dados)

export const atualizarOferta = (negocioId: number, ofertaId: number, dados: OfertaRequest) =>
  api.put<OfertaResponse>(`${base(negocioId)}/${ofertaId}`, dados)

/** DELETE — usado no "Encerrar promoção". */
export const excluirOferta = (negocioId: number, ofertaId: number) =>
  api.delete(`${base(negocioId)}/${ofertaId}`)

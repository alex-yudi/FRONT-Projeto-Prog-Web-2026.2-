import { api } from '@/lib/http'
import type { AvisoRequest, AvisoResponse, Paginacao, RespostaDono } from '@/types'

const base = (negocioId: number) => `/negocios/${negocioId}/avisos`

/** GET — paginado e público. Não existe GET de um aviso por id. */
export const getAvisos = (negocioId: number, params?: Paginacao, signal?: AbortSignal) =>
  api.get<AvisoResponse[]>(base(negocioId), params, signal)

export const criarAviso = (negocioId: number, dados: AvisoRequest) =>
  api.post<AvisoResponse>(base(negocioId), dados)

export const atualizarAviso = (negocioId: number, avisoId: number, dados: AvisoRequest) =>
  api.put<AvisoResponse>(`${base(negocioId)}/${avisoId}`, dados)

export const excluirAviso = (negocioId: number, avisoId: number) => api.delete(`${base(negocioId)}/${avisoId}`)

/** PUT .../resposta-dono — só o dono do negócio (ou ADMIN) confirma ou contesta. */
export const responderAviso = (negocioId: number, avisoId: number, resposta: RespostaDono) =>
  api.put<AvisoResponse>(`${base(negocioId)}/${avisoId}/resposta-dono`, { resposta })

import { api } from '@/lib/http'
import type {
  AvisoResponse,
  NegocioResponse,
  Paginacao,
  UsuarioAtualizacaoRequest,
  UsuarioRegistroRequest,
  UsuarioResponse,
} from '@/types'

/** POST /usuarios (público). O CEP vai sem hífen. */
export const cadastrarUsuario = (dados: UsuarioRegistroRequest) => api.post<UsuarioResponse>('/usuarios', dados)

export const getMe = () => api.get<UsuarioResponse>('/usuarios/me')

/** PUT /usuarios/me — sem senha. Se o e-mail mudar, o token atual deixa de valer: faça login de novo. */
export const atualizarMe = (dados: UsuarioAtualizacaoRequest) => api.put<UsuarioResponse>('/usuarios/me', dados)

/** DELETE /usuarios/me — soft delete; desvincula os negócios do usuário. */
export const excluirMe = () => api.delete('/usuarios/me')

export const getMeusAvisos = (params?: Paginacao, signal?: AbortSignal) =>
  api.get<AvisoResponse[]>('/usuarios/me/avisos', params, signal)

/** GET /usuarios/me/negocios — negócios de que o usuário logado é dono, mais recentes primeiro. */
export const getMeusNegocios = () => api.get<NegocioResponse[]>('/usuarios/me/negocios')

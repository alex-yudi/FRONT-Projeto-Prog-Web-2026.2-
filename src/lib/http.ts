import { ApiError, type ProblemDetail } from '@/lib/problem'
import { clearToken, decodeToken, getToken } from '@/lib/token'

/** Em dev, o proxy do Vite leva /api para o back (ver vite.config.ts e .env.example). */
const BASE_URL = import.meta.env.VITE_API_URL ?? '/api/v1'

/** Disparado quando o token vence ou a API o recusa; o AuthContext limpa a sessão ao ouvir. */
export const EVENTO_SESSAO_EXPIRADA = 'bairro:sessao-expirada'

type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
type Params = object

function encerrarSessao() {
  clearToken()
  window.dispatchEvent(new Event(EVENTO_SESSAO_EXPIRADA))
}

function tokenValido(): string | null {
  const token = getToken()
  if (!token) return null
  const payload = decodeToken(token)
  if (!payload || payload.exp * 1000 < Date.now()) {
    encerrarSessao()
    return null
  }
  return token
}

function montarUrl(path: string, params?: Params): string {
  const query = new URLSearchParams()
  for (const [chave, valor] of Object.entries(params ?? {})) {
    if (valor !== undefined && valor !== null && valor !== '') query.set(chave, String(valor))
  }
  const texto = query.toString()
  return `${BASE_URL}${path}${texto ? `?${texto}` : ''}`
}

function problema(status: number, title: string, detail: string, instance: string): ProblemDetail {
  return { type: 'about:blank', title, status, detail, instance, timestamp: new Date().toISOString() }
}

async function request<T>(
  metodo: Metodo,
  path: string,
  opcoes: { params?: Params; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  const url = montarUrl(path, opcoes.params)
  const token = tokenValido()
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (opcoes.body !== undefined) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let resposta: Response
  try {
    resposta = await fetch(url, {
      method: metodo,
      headers,
      body: opcoes.body === undefined ? undefined : JSON.stringify(opcoes.body),
      signal: opcoes.signal,
    })
  } catch (erro) {
    // Cancelada por quem pediu (ex.: a tela mudou): repassa o AbortError, não é falha de conexão.
    if (opcoes.signal?.aborted) throw erro
    throw new ApiError(problema(0, 'Sem conexão', 'Não foi possível conectar ao servidor. Tente novamente.', url))
  }

  const texto = await resposta.text()
  let corpo: unknown
  try {
    corpo = texto ? JSON.parse(texto) : undefined
  } catch {
    // Resposta que não é JSON (ex.: página de erro do proxy quando o back está fora do ar).
    corpo = undefined
  }

  if (!resposta.ok) {
    // Token recusado (vencido, inválido ou de conta excluída): o Spring Security responde 401/403
    // vazio ou com o erro padrão dele. Um 403 de regra (ex.: não é o dono) vem como ProblemDetail.
    const ehProblemDetail = !!corpo && typeof corpo === 'object' && 'detail' in corpo
    if ((resposta.status === 401 || resposta.status === 403) && !ehProblemDetail && token) encerrarSessao()
    if (ehProblemDetail) throw new ApiError(corpo as ProblemDetail)
    const detalhe =
      resposta.status === 401 || resposta.status === 403
        ? 'Sua sessão expirou ou você não tem acesso. Entre novamente.'
        : 'Algo deu errado. Tente novamente.'
    throw new ApiError(problema(resposta.status, resposta.statusText || 'Erro', detalhe, url))
  }

  return corpo as T
}

/** É o erro de uma requisição cancelada pelo AbortController (não deve virar mensagem na tela). */
export const foiCancelada = (erro: unknown) => erro instanceof DOMException && erro.name === 'AbortError'

/**
 * Atalhos usados pelos services: `api.get<NegocioResponse[]>('/negocios', { bairro })`.
 * O `signal` do GET permite cancelar a requisição (o `useAsync` cancela quando a tela muda).
 */
export const api = {
  get: <T>(path: string, params?: Params, signal?: AbortSignal) => request<T>('GET', path, { params, signal }),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, { body }),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, { body }),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, { body }),
  delete: (path: string) => request<void>('DELETE', path),
}

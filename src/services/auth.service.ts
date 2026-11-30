import { api } from '@/lib/http'
import { ApiError, getProblem } from '@/lib/problem'
import { clearToken, decodeToken, getToken, setToken, type TokenPayload } from '@/lib/token'
import type { LoginRequest, LoginResponse } from '@/types'

/** POST /auth/login — guarda o token e devolve o payload (e-mail, role, exp). */
export async function login(dados: LoginRequest): Promise<TokenPayload | null> {
  try {
    const { token } = await api.post<LoginResponse>('/auth/login', dados)
    setToken(token)
    return decodeToken(token)
  } catch (erro) {
    // O back responde credencial errada com o erro padrão do Spring (403, sem ProblemDetail).
    const problema = getProblem(erro)
    if (problema.status === 401 || problema.status === 403) {
      throw new ApiError({ ...problema, status: 401, title: 'Não autorizado', detail: 'E-mail ou senha inválidos.' })
    }
    throw erro
  }
}

/** POST /auth/logout — o servidor não guarda sessão: mesmo se a chamada falhar, o token é descartado. */
export async function logout(): Promise<void> {
  try {
    await api.post<void>('/auth/logout')
  } catch {
    // Token já vencido ou back fora do ar: sair continua valendo no cliente.
  } finally {
    clearToken()
  }
}

/** Sessão atual a partir do token salvo; null se ninguém fez login. */
export function getSessao(): TokenPayload | null {
  const token = getToken()
  return token ? decodeToken(token) : null
}

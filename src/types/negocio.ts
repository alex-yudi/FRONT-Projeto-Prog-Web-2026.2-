import type { CategoriaNegocio, Paginacao } from './common'

export interface NegocioResponse {
  id: number
  nome: string
  categoria: CategoriaNegocio
  cep: string
  numero: string
  /** Rua vinda do CEP; null quando o CEP não tem rua. */
  logradouro: string | null
  bairro: string
  /** cidade, uf, latitude e longitude vêm nulos em negócios cadastrados antes da geolocalização. */
  cidade: string | null
  uf: string | null
  descricao: string
  /** Pino confirmado no mapa por quem cadastrou. */
  latitude: number | null
  longitude: number | null
  /** null = perfil ainda não reivindicado. */
  donoId: number | null
  /** Só vem preenchida quando a listagem recebe `lat`/`lng` (posição do usuário). */
  distanciaMetros?: number | null
  /** Itens da seção "Catálogo" do perfil, na ordem do dono. */
  catalogo: string[]
  /** Só no GET /negocios/:id com login: se o usuário segue o negócio. null nas listas e para visitante. */
  seguindo?: boolean | null
  /**
   * @deprecated A API não envia este campo. Só mantém o mapa antigo do Feed e da Busca compilando
   * até usarem `latitude`/`longitude` no `<Mapa>`.
   */
  mapa?: { x: number; y: number }
}

/** Mesmo formato para POST e PUT (envia todos os campos). */
export interface NegocioRequest {
  nome: string
  categoria: CategoriaNegocio
  cep: string
  numero: string
  /** Até 500 caracteres. */
  descricao: string
  /** Pino confirmado no mapa (o CEP só sugere a posição da rua). A API exige os dois. */
  latitude?: number | null
  longitude?: number | null
  /** Até 30 itens de até 60 caracteres. No PUT, enviar a lista atual: sem ela, o catálogo é apagado. */
  catalogo?: string[]
  /** @deprecated A API ignora: o bairro vem do CEP. Remover quando o NegocioForm parar de enviar. */
  bairro?: string
}

export interface NegocioFiltros extends Paginacao {
  /** Igualdade exata (diferencia maiúsculas e acentos). Ignorado quando há `raio`. */
  bairro?: string
  categoria?: CategoriaNegocio
  /** Busca no nome e na descrição do negócio. */
  q?: string
  /** Posição do usuário (GPS). Com ela, cada negócio vem com `distanciaMetros`. */
  lat?: number
  lng?: number
  /** Metros, até 5000; exige `lat`/`lng`. Traz os negócios no raio, do mais perto ao mais longe. */
  raio?: number
}

/** GET /negocios/{id}/metricas — números do Painel (só o dono ou ADMIN). */
export interface NegocioMetricas {
  negocioId: number
  /** Aberturas do perfil por outras pessoas nos últimos 7 dias. */
  visualizacoesSemana: number
  seguidores: number
  /** Avisos que o dono ainda não confirmou nem contestou. */
  avisosParaRevisar: number
}

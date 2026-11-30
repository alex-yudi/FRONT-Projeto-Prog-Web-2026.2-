/** GET /negocios/bairros — bairro com negócios; latitude/longitude = centro (média dos negócios). */
export interface BairroResponse {
  nome: string
  cidade: string
  uf: string
  latitude: number
  longitude: number
}

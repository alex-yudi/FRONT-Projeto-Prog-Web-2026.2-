/** GET /localizacao/cep/:cep — endereço do CEP e a posição sugerida para o pino. */
export interface EnderecoResolvido {
  /** 8 dígitos, sem hífen. */
  cep: string
  logradouro: string | null
  bairro: string
  cidade: string
  uf: string
  latitude: number
  longitude: number
  /** true = a rua não foi achada e o ponto é o centro da cidade: peça para arrastar o pino. */
  coordenadaAproximada: boolean
}

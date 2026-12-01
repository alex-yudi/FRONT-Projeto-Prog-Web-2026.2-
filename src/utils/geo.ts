export interface Coordenada {
  latitude: number
  longitude: number
}

/** Centro de Mossoró: ponto padrão do mapa quando não há GPS nem bairro com negócios. */
export const CENTRO_MOSSORO: Coordenada = { latitude: -5.1875, longitude: -37.3442 }


/** Raio da busca por proximidade (regra: até 2 km da posição do usuário). */
export const RAIO_PADRAO_METROS = 2000

const RAIO_TERRA_METROS = 6_371_000

/** Distância em linha reta, em metros arredondados (Haversine, a mesma conta do back). */
export function distanciaMetros(a: Coordenada, b: Coordenada): number {
  const rad = (graus: number) => (graus * Math.PI) / 180
  const dLat = rad(b.latitude - a.latitude)
  const dLng = rad(b.longitude - a.longitude)
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLng / 2) ** 2
  return Math.round(2 * RAIO_TERRA_METROS * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)))
}

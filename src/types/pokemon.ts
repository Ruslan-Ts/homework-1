// Minimal shapes of the PokeAPI v2 responses: only the fields this app reads.
// Docs: https://pokeapi.co/v2/

export interface NamedApiResource {
  name: string
  url: string
}

export interface PokemonListResponse {
  count: number
  next: string | null
  previous: string | null
  results: NamedApiResource[]
}

export interface PokemonApiResponse {
  id: number
  name: string
  /** Decimetres. */
  height: number
  /** Hectograms. */
  weight: number
  types: { slot: number; type: NamedApiResource }[]
  stats: { base_stat: number; stat: NamedApiResource }[]
  sprites: {
    front_default: string | null
    other?: {
      'official-artwork'?: { front_default: string | null }
    }
  }
}

export interface PokemonStat {
  name: string
  value: number
}

/** View model used by the UI. */
export interface Pokemon {
  id: number
  name: string
  heightM: number
  weightKg: number
  types: string[]
  stats: PokemonStat[]
  imageUrl: string | null
}

export interface PokemonPage {
  items: Pokemon[]
  total: number
  hasMore: boolean
  /** Offset of the next list page. Can exceed the item count when details failed. */
  nextOffset: number
}

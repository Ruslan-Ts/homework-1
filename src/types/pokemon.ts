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
      'official-artwork'?: { front_default: string | null; front_shiny?: string | null }
    }
  }
}

/** Extra fields of /pokemon/{id} that only the details dialog reads. */
export interface PokemonDetailsApiResponse extends PokemonApiResponse {
  base_experience: number | null
  abilities: { is_hidden: boolean; slot: number; ability: NamedApiResource }[]
  species: NamedApiResource
}

export interface PokemonSpeciesApiResponse {
  capture_rate: number | null
  habitat: NamedApiResource | null
  generation: NamedApiResource | null
  genera: { genus: string; language: NamedApiResource }[]
  flavor_text_entries: { flavor_text: string; language: NamedApiResource }[]
  evolution_chain: { url: string } | null
}

export interface ChainLinkApiResponse {
  species: NamedApiResource
  evolves_to: ChainLinkApiResponse[]
}

export interface EvolutionChainApiResponse {
  chain: ChainLinkApiResponse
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

export interface PokemonAbility {
  name: string
  hidden: boolean
}

export interface EvolutionStage {
  /** Species id, which is also the id of its default Pokémon. */
  id: number
  name: string
  imageUrl?: string
  evolvesTo: EvolutionStage[]
}

/**
 * View model of the details dialog. Optional fields are left out when the API
 * has no value, so the UI never sees null.
 */
export interface PokemonDetails extends Pokemon {
  abilities: PokemonAbility[]
  baseExperience?: number
  shinyImageUrl?: string
  description?: string
  genus?: string
  /** Roman numeral, e.g. "IV". */
  generation?: string
  habitat?: string
  captureRate?: number
  /** Only when the chain has more than one stage. */
  evolution?: EvolutionStage
}

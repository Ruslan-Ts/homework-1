import type {
  ChainLinkApiResponse,
  EvolutionChainApiResponse,
  EvolutionStage,
  NamedApiResource,
  Pokemon,
  PokemonApiResponse,
  PokemonDetails,
  PokemonDetailsApiResponse,
  PokemonListResponse,
  PokemonPage,
  PokemonSpeciesApiResponse,
} from '../types/pokemon'

export const API_BASE_URL = 'https://pokeapi.co/api/v2'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, url: string) {
    super(`PokeAPI request failed: ${status} ${url}`)
    this.name = 'ApiError'
    this.status = status
  }
}

// PokeAPI fair use policy asks clients to cache resources locally.
// Responses are static, so an in-memory cache for the session is enough.
// The cache stores settled data only, so an aborted request is never cached.
const cache = new Map<string, unknown>()

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  if (cache.has(url)) return cache.get(url) as T

  const response = await fetch(url, { signal })
  if (!response.ok) throw new ApiError(response.status, url)

  const data = (await response.json()) as T
  cache.set(url, data)
  return data
}

function toPokemon(data: PokemonApiResponse): Pokemon {
  return {
    id: data.id,
    name: data.name,
    heightM: data.height / 10,
    weightKg: data.weight / 10,
    types: [...data.types].sort((a, b) => a.slot - b.slot).map((t) => t.type.name),
    stats: data.stats.map((s) => ({ name: s.stat.name, value: s.base_stat })),
    imageUrl:
      data.sprites.other?.['official-artwork']?.front_default ??
      data.sprites.front_default ??
      null,
  }
}

async function fetchDetails(
  resources: NamedApiResource[],
  signal?: AbortSignal,
): Promise<Pokemon[]> {
  // One failed detail request must not hide the rest of the page.
  const settled = await Promise.allSettled(
    resources.map((item) => getJson<PokemonApiResponse>(item.url, signal)),
  )
  const details: PokemonApiResponse[] = []
  const failures: unknown[] = []
  for (const result of settled) {
    if (result.status === 'fulfilled') details.push(result.value)
    else failures.push(result.reason)
  }

  if (details.length === 0 && failures.length > 0) throw failures[0]
  if (failures.length > 0 && !signal?.aborted) {
    console.warn(`Skipped ${failures.length} Pokémon that failed to load`, failures)
  }

  return details.map(toPokemon)
}

export async function fetchPokemonPage(
  offset: number,
  limit: number,
  signal?: AbortSignal,
): Promise<PokemonPage> {
  const params = new URLSearchParams({ offset: String(offset), limit: String(limit) })
  const list = await getJson<PokemonListResponse>(
    `${API_BASE_URL}/pokemon?${params}`,
    signal,
  )

  const items = await fetchDetails(list.results, signal)

  return {
    items,
    total: list.count,
    hasMore: list.next !== null,
    nextOffset: offset + list.results.length,
  }
}

// PokeAPI has no partial name search, so the full name list (about 1350
// entries, one cached request) is filtered on the client.
const ALL_POKEMON_LIMIT = 100000

export async function searchPokemonByName(
  query: string,
  offset: number,
  limit: number,
  signal?: AbortSignal,
): Promise<PokemonPage> {
  const needle = query.trim().toLowerCase()
  const params = new URLSearchParams({ limit: String(ALL_POKEMON_LIMIT) })
  const list = await getJson<PokemonListResponse>(
    `${API_BASE_URL}/pokemon?${params}`,
    signal,
  )

  const matches = list.results.filter((item) => item.name.includes(needle))
  const slice = matches.slice(offset, offset + limit)
  const items = slice.length > 0 ? await fetchDetails(slice, signal) : []
  const nextOffset = offset + slice.length

  return {
    items,
    total: matches.length,
    hasMore: nextOffset < matches.length,
    nextOffset,
  }
}

/** Last path segment of a resource URL, e.g. .../pokemon-species/133/ → 133. */
function idFromUrl(url: string): number {
  return Number(url.split('/').filter(Boolean).at(-1))
}

const cleanText = (text: string) =>
  text
    .replace(/\u00ad\s*/g, '')
    .replace(/\s+/g, ' ')
    .trim()

/** "generation-iv" → "IV". */
const formatGeneration = (name: string) => name.replace(/^generation-/, '').toUpperCase()

function speciesFields(species: PokemonSpeciesApiResponse): Partial<PokemonDetails> {
  const fields: Partial<PokemonDetails> = {}
  const english = (entry: { language: NamedApiResource }) => entry.language.name === 'en'

  const description = cleanText(species.flavor_text_entries.filter(english).at(-1)?.flavor_text ?? '')
  if (description) fields.description = description
  const genus = species.genera.find(english)?.genus.trim()
  if (genus) fields.genus = genus
  if (species.generation) fields.generation = formatGeneration(species.generation.name)
  if (species.habitat) fields.habitat = species.habitat.name
  if (species.capture_rate !== null) fields.captureRate = species.capture_rate
  return fields
}

function collectSpeciesIds(link: ChainLinkApiResponse): number[] {
  return [idFromUrl(link.species.url), ...link.evolves_to.flatMap(collectSpeciesIds)]
}

async function fetchEvolution(
  url: string,
  signal?: AbortSignal,
): Promise<EvolutionStage | undefined> {
  const { chain } = await getJson<EvolutionChainApiResponse>(url, signal)
  const ids = collectSpeciesIds(chain)
  if (ids.length < 2) return undefined

  // Stage images come from each default Pokémon; a failed one only loses its image.
  const settled = await Promise.allSettled(
    ids.map((id) => getJson<PokemonApiResponse>(`${API_BASE_URL}/pokemon/${id}/`, signal)),
  )
  const images = new Map<number, string>()
  settled.forEach((result, i) => {
    const imageUrl = result.status === 'fulfilled' ? toPokemon(result.value).imageUrl : null
    if (imageUrl) images.set(ids[i], imageUrl)
  })

  const toStage = (link: ChainLinkApiResponse): EvolutionStage => {
    const id = idFromUrl(link.species.url)
    const imageUrl = images.get(id)
    return {
      id,
      name: link.species.name,
      ...(imageUrl ? { imageUrl } : {}),
      evolvesTo: link.evolves_to.map(toStage),
    }
  }
  return toStage(chain)
}

/**
 * Pokémon, species and evolution chain for the details dialog. Only the
 * Pokémon request is required: without species or chain those parts are left out.
 */
export async function fetchPokemonDetails(
  id: number,
  signal?: AbortSignal,
): Promise<PokemonDetails> {
  // Same URL as the list results, so a loaded card comes from the cache.
  const data = await getJson<PokemonDetailsApiResponse>(`${API_BASE_URL}/pokemon/${id}/`, signal)

  const details: PokemonDetails = {
    ...toPokemon(data),
    abilities: [...data.abilities]
      .sort((a, b) => a.slot - b.slot)
      .map((a) => ({ name: a.ability.name, hidden: a.is_hidden })),
  }
  if (data.base_experience !== null) details.baseExperience = data.base_experience
  const shiny = data.sprites.other?.['official-artwork']?.front_shiny
  if (shiny) details.shinyImageUrl = shiny

  try {
    const species = await getJson<PokemonSpeciesApiResponse>(data.species.url, signal)
    Object.assign(details, speciesFields(species))
    if (species.evolution_chain) {
      const evolution = await fetchEvolution(species.evolution_chain.url, signal)
      if (evolution) details.evolution = evolution
    }
  } catch (error) {
    if (signal?.aborted) throw error
    console.warn(`Species data for Pokémon ${id} failed to load`, error)
  }

  return details
}

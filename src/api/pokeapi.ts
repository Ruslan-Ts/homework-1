import type {
  Pokemon,
  PokemonApiResponse,
  PokemonListResponse,
  PokemonPage,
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

  // One failed detail request must not hide the rest of the page.
  const settled = await Promise.allSettled(
    list.results.map((item) => getJson<PokemonApiResponse>(item.url, signal)),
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

  return {
    items: details.map(toPokemon),
    total: list.count,
    hasMore: list.next !== null,
    nextOffset: offset + list.results.length,
  }
}

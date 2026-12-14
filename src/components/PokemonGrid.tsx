import type { Pokemon } from '../types/pokemon'
import { CardSkeleton } from './CardSkeleton'
import { PokemonCard } from './PokemonCard'

interface PokemonGridProps {
  items: Pokemon[]
  skeletonCount: number
  onSelect: (id: number) => void
}

export function PokemonGrid({ items, skeletonCount, onSelect }: PokemonGridProps) {
  return (
    <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {items.map((pokemon) => (
        <li key={pokemon.id}>
          <PokemonCard pokemon={pokemon} onSelect={onSelect} />
        </li>
      ))}
      {Array.from({ length: skeletonCount }, (_, i) => (
        <li key={`skeleton-${i}`} aria-hidden="true">
          <CardSkeleton />
        </li>
      ))}
    </ul>
  )
}

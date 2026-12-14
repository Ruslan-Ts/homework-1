import { useState } from 'react'
import type { Pokemon } from '../types/pokemon'
import { StatBar } from './StatBar'
import { TypeBadge } from './TypeBadge'

const formatId = (id: number) => `#${String(id).padStart(3, '0')}`
const formatName = (name: string) => name.replace(/-/g, ' ')

export function PokemonCard({ pokemon }: { pokemon: Pokemon }) {
  const [imageFailed, setImageFailed] = useState(false)
  const name = formatName(pokemon.name)
  const showImage = pokemon.imageUrl !== null && !imageFailed

  return (
    <article className="flex h-full flex-col rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200 transition dark:bg-gray-900 dark:ring-gray-800 hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex aspect-square items-center justify-center rounded-xl bg-gray-50 dark:bg-gray-800">
        {showImage ? (
          <img
            src={pokemon.imageUrl ?? undefined}
            alt={name}
            width={475}
            height={475}
            loading="lazy"
            decoding="async"
            className="h-4/5 w-4/5 object-contain"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span className="text-sm text-gray-400 dark:text-gray-500">Немає зображення</span>
        )}
      </div>

      <header className="mt-3">
        <p className="text-xs font-semibold tabular-nums text-gray-400 dark:text-gray-500">{formatId(pokemon.id)}</p>
        <h2 className="text-lg font-bold capitalize leading-tight text-gray-900 dark:text-gray-100">{name}</h2>
      </header>

      <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Типи">
        {pokemon.types.map((type) => (
          <TypeBadge key={type} type={type} />
        ))}
      </ul>

      <dl className="mt-3 grid grid-cols-2 gap-2 text-center">
        <div className="rounded-lg bg-gray-50 py-1.5 dark:bg-gray-800">
          <dt className="text-xs text-gray-500 dark:text-gray-400">Зріст</dt>
          <dd className="text-sm font-semibold text-gray-800 dark:text-gray-100">{pokemon.heightM} м</dd>
        </div>
        <div className="rounded-lg bg-gray-50 py-1.5 dark:bg-gray-800">
          <dt className="text-xs text-gray-500 dark:text-gray-400">Вага</dt>
          <dd className="text-sm font-semibold text-gray-800 dark:text-gray-100">{pokemon.weightKg} кг</dd>
        </div>
      </dl>

      <dl className="mt-3 space-y-1" aria-label="Базові характеристики">
        {pokemon.stats.map((stat) => (
          <StatBar key={stat.name} stat={stat} />
        ))}
      </dl>
    </article>
  )
}

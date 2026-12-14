import type { PokemonStat } from '../types/pokemon'

const STAT_LABELS: Record<string, string> = {
  hp: 'HP',
  attack: 'Atk',
  defense: 'Def',
  'special-attack': 'SpA',
  'special-defense': 'SpD',
  speed: 'Spe',
}

// Highest possible base stat in the games.
const MAX_BASE_STAT = 255

export function StatBar({ stat }: { stat: PokemonStat }) {
  const percent = Math.min(100, Math.round((stat.value / MAX_BASE_STAT) * 100))
  const label = STAT_LABELS[stat.name] ?? stat.name

  return (
    <div className="grid grid-cols-[2.5rem_2rem_1fr] items-center gap-2 text-xs">
      <dt className="font-medium text-gray-500 dark:text-gray-400" title={stat.name}>
        {label}
      </dt>
      <dd className="text-right font-semibold tabular-nums text-gray-800 dark:text-gray-100">{stat.value}</dd>
      <dd aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
        <div className="h-full rounded-full bg-red-500" style={{ width: `${percent}%` }} />
      </dd>
    </div>
  )
}

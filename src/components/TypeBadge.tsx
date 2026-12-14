// Full class strings so Tailwind can detect them at build time.
const TYPE_STYLES: Record<string, string> = {
  normal: 'bg-stone-400 text-white',
  fire: 'bg-orange-500 text-white',
  water: 'bg-blue-500 text-white',
  electric: 'bg-yellow-400 text-yellow-950',
  grass: 'bg-green-500 text-white',
  ice: 'bg-cyan-300 text-cyan-950',
  fighting: 'bg-red-700 text-white',
  poison: 'bg-purple-500 text-white',
  ground: 'bg-amber-600 text-white',
  flying: 'bg-indigo-400 text-white',
  psychic: 'bg-pink-500 text-white',
  bug: 'bg-lime-600 text-white',
  rock: 'bg-yellow-700 text-white',
  ghost: 'bg-violet-700 text-white',
  dragon: 'bg-indigo-700 text-white',
  dark: 'bg-neutral-700 text-white',
  steel: 'bg-slate-400 text-white',
  fairy: 'bg-pink-300 text-pink-950',
  stellar: 'bg-teal-500 text-white',
}

const FALLBACK_STYLE = 'bg-gray-300 text-gray-900'

export function TypeBadge({ type }: { type: string }) {
  return (
    <li
      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${TYPE_STYLES[type] ?? FALLBACK_STYLE}`}
    >
      {type}
    </li>
  )
}

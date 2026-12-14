import { useState } from 'react'
import type { PokemonDetails } from '../types/pokemon'
import { formatId, formatName } from '../utils/format'
import { EvolutionChain } from './EvolutionChain'
import { StatBar } from './StatBar'
import { FALLBACK_STYLE, TYPE_STYLES } from '../utils/typeStyles'
import { TypeBadge } from './TypeBadge'

/** Highest catch rate in the games. */
const MAX_CAPTURE_RATE = 255

const sectionTitle = 'mb-2 text-sm font-bold text-gray-900 dark:text-gray-100'
const toggleButton =
  'inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold ring-1 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600'

interface PokemonDetailsViewProps {
  details: PokemonDetails
  titleId: string
  onSelect: (id: number) => void
}

/** Every optional row and block is rendered only when the API has a value for it. */
export function PokemonDetailsView({ details, titleId, onSelect }: PokemonDetailsViewProps) {
  const [shiny, setShiny] = useState(false)
  const [imageFailed, setImageFailed] = useState(false)

  const name = formatName(details.name)
  const imageUrl = shiny && details.shinyImageUrl ? details.shinyImageUrl : details.imageUrl
  const heroStyle = TYPE_STYLES[details.types[0]] ?? FALLBACK_STYLE

  // The third item capitalizes API names such as the habitat, but not units like «кг».
  const facts: [string, string, boolean?][] = [
    ['Зріст', `${details.heightM} м`],
    ['Вага', `${details.weightKg} кг`],
  ]
  if (details.baseExperience !== undefined) facts.push(['Базовий досвід', String(details.baseExperience)])
  if (details.generation) facts.push(['Покоління', details.generation])
  if (details.habitat) facts.push(['Середовище', formatName(details.habitat), true])
  if (details.captureRate !== undefined) {
    facts.push(['Шанс піймати', `${details.captureRate} / ${MAX_CAPTURE_RATE}`])
  }

  return (
    <>
      <div className={`flex h-56 items-center justify-center sm:h-64 ${heroStyle}`}>
        {imageUrl && !imageFailed ? (
          <img
            key={imageUrl}
            src={imageUrl}
            alt={shiny ? `${name}, shiny` : name}
            width={475}
            height={475}
            className="h-5/6 w-auto object-contain drop-shadow-lg"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span className="text-sm opacity-80">Немає зображення</span>
        )}
      </div>

      <div className="space-y-6 p-5 sm:p-6">
        <header>
          <p className="text-xs font-semibold tabular-nums text-gray-400 dark:text-gray-500">{formatId(details.id)}</p>
          <h2 id={titleId} className="text-2xl font-extrabold capitalize leading-tight text-gray-900 dark:text-gray-100">
            {name}
          </h2>
          {details.genus && <p className="text-sm text-gray-500 dark:text-gray-400">{details.genus}</p>}
          {details.types.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Типи">
              {details.types.map((type) => (
                <TypeBadge key={type} type={type} />
              ))}
            </ul>
          )}
        </header>

        {details.shinyImageUrl && (
          <div className="flex flex-wrap gap-2">
            {details.shinyImageUrl && (
              <button
                type="button"
                aria-pressed={shiny}
                onClick={() => {
                  setShiny((value) => !value)
                  setImageFailed(false)
                }}
                className={`${toggleButton} ${
                  shiny
                    ? 'bg-amber-100 text-amber-900 ring-amber-300 dark:bg-amber-900 dark:text-amber-100 dark:ring-amber-700'
                    : 'bg-white text-gray-700 ring-gray-300 hover:bg-gray-50 dark:bg-gray-900 dark:text-gray-200 dark:ring-gray-700 dark:hover:bg-gray-800'
                }`}
              >
                <span aria-hidden="true">✦</span> Shiny
              </button>
            )}
          </div>
        )}

        {details.description && (
          <p className="text-sm leading-relaxed text-gray-700 dark:text-gray-300">{details.description}</p>
        )}

        <section aria-labelledby={`${titleId}-facts`}>
          <h3 id={`${titleId}-facts`} className={sectionTitle}>
            Дані
          </h3>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {facts.map(([label, value, capitalize]) => (
              <div key={label} className="rounded-lg bg-gray-50 px-3 py-2 dark:bg-gray-800">
                <dt className="text-xs text-gray-500 dark:text-gray-400">{label}</dt>
                <dd className={`text-sm font-semibold text-gray-800 dark:text-gray-100 ${capitalize ? 'capitalize' : ''}`}>
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {details.abilities.length > 0 && (
          <section aria-labelledby={`${titleId}-abilities`}>
            <h3 id={`${titleId}-abilities`} className={sectionTitle}>
              Здібності
            </h3>
            <ul className="flex flex-wrap gap-2">
              {details.abilities.map((ability) => (
                <li
                  key={ability.name}
                  className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-sm capitalize text-gray-800 dark:bg-gray-800 dark:text-gray-100"
                >
                  {formatName(ability.name)}
                  {ability.hidden && (
                    <span className="rounded-full bg-gray-300 px-1.5 text-xs normal-case text-gray-700 dark:bg-gray-600 dark:text-gray-100">
                      прихована
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {details.stats.length > 0 && (
          <section aria-labelledby={`${titleId}-stats`}>
            <h3 id={`${titleId}-stats`} className={sectionTitle}>
              Базові характеристики
            </h3>
            <dl className="space-y-1.5">
              {details.stats.map((stat) => (
                <StatBar key={stat.name} stat={stat} />
              ))}
            </dl>
          </section>
        )}

        {details.evolution && (
          <section aria-labelledby={`${titleId}-evolution`}>
            <h3 id={`${titleId}-evolution`} className={sectionTitle}>
              Еволюція
            </h3>
            <EvolutionChain root={details.evolution} currentId={details.id} onSelect={onSelect} />
          </section>
        )}
      </div>
    </>
  )
}

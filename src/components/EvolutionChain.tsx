import { Fragment, useState } from 'react'
import type { EvolutionStage } from '../types/pokemon'
import { formatName } from '../utils/format'

/** Stages grouped by depth: [[eevee], [vaporeon, jolteon, …]]. */
function toLevels(root: EvolutionStage): EvolutionStage[][] {
  const levels: EvolutionStage[][] = []
  let current = [root]
  while (current.length > 0) {
    levels.push(current)
    current = current.flatMap((stage) => stage.evolvesTo)
  }
  return levels
}

function StageImage({ stage }: { stage: EvolutionStage }) {
  const [failed, setFailed] = useState(false)
  if (!stage.imageUrl || failed) {
    return <span aria-hidden="true" className="size-16 rounded-full bg-gray-100 dark:bg-gray-800" />
  }
  return (
    <img
      src={stage.imageUrl}
      alt=""
      width={64}
      height={64}
      loading="lazy"
      className="size-16 object-contain"
      onError={() => setFailed(true)}
    />
  )
}

interface EvolutionChainProps {
  root: EvolutionStage
  currentId: number
  onSelect: (id: number) => void
}

export function EvolutionChain({ root, currentId, onSelect }: EvolutionChainProps) {
  const stageClass =
    'flex w-24 flex-col items-center gap-1 rounded-xl p-2 text-xs font-semibold capitalize'

  const levels = toLevels(root)
  // A wide level (e.g. the 8 Eevee evolutions) wraps, so the stages go top to bottom.
  const vertical = levels.some((level) => level.length > 2)

  return (
    <ol
      className={`flex items-center justify-center gap-2 ${vertical ? 'flex-col' : 'flex-wrap'}`}
    >
      {levels.map((level, i) => (
        <Fragment key={level[0].id}>
          {i > 0 && (
            <li aria-hidden="true" className="text-gray-400 dark:text-gray-500">
              {vertical ? '↓' : '→'}
            </li>
          )}
          <li>
            <ul className="flex flex-wrap justify-center gap-1">
              {level.map((stage) => (
                <li key={stage.id}>
                  {stage.id === currentId ? (
                    <div
                      aria-current="true"
                      className={`${stageClass} bg-red-50 text-red-700 ring-1 ring-red-200 dark:bg-red-950 dark:text-red-300 dark:ring-red-900`}
                    >
                      <StageImage stage={stage} />
                      {formatName(stage.name)}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSelect(stage.id)}
                      className={`${stageClass} cursor-pointer text-gray-700 transition hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-red-600 dark:text-gray-200 dark:hover:bg-gray-800`}
                    >
                      <StageImage stage={stage} />
                      {formatName(stage.name)}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </li>
        </Fragment>
      ))}
    </ol>
  )
}

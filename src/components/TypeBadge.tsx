import { FALLBACK_STYLE, TYPE_STYLES } from '../utils/typeStyles'

export function TypeBadge({ type }: { type: string }) {
  return (
    <li
      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${TYPE_STYLES[type] ?? FALLBACK_STYLE}`}
    >
      {type}
    </li>
  )
}

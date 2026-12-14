import { useEffect, useState } from 'react'

const DEBOUNCE_MS = 300

interface SearchFieldProps {
  onSearch: (query: string) => void
}

/** Name search input. Calls `onSearch` once typing pauses for 300 ms. */
export function SearchField({ onSearch }: SearchFieldProps) {
  const [value, setValue] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => onSearch(value.trim()), DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [value, onSearch])

  return (
    <div className="mb-6 max-w-md">
      <label htmlFor="pokemon-search" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
        Пошук за імʼям
      </label>
      <input
        id="pokemon-search"
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Наприклад, pikachu"
        autoComplete="off"
        spellCheck={false}
        className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm shadow-sm placeholder:text-gray-400 focus:border-red-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-red-500/30"
      />
    </div>
  )
}

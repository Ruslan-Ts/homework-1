import { useState } from 'react'
import { PokemonGrid } from './components/PokemonGrid'
import { PokemonModal } from './components/PokemonModal'
import { SearchField } from './components/SearchField'
import { ThemeToggle } from './components/ThemeToggle'
import { PAGE_SIZE, usePokemonCatalog } from './hooks/usePokemonCatalog'
import { useSelectedPokemon } from './hooks/useSelectedPokemon'
import { useTheme } from './hooks/useTheme'

function App() {
  const [query, setQuery] = useState('')
  const { theme, toggleTheme } = useTheme()
  const { items, total, hasMore, status, loadMore, retry } = usePokemonCatalog(query)
  const isLoading = status === 'loading'
  const isSearch = query !== ''
  const { selectedId, open, replace, close } = useSelectedPokemon()

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-950" inert={selectedId !== null}>
      <header className="bg-red-600 text-white shadow dark:bg-red-800">
        <div className="mx-auto flex max-w-screen-2xl items-center justify-between gap-4 px-4 py-6 sm:px-6">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Pokédex</h1>
            <p className="mt-1 text-sm text-red-100">Каталог покемонів із даними PokeAPI</p>
          </div>
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </div>
      </header>

      <main className="mx-auto max-w-screen-2xl px-4 py-6 sm:px-6" aria-busy={isLoading}>
        <SearchField onSearch={setQuery} />

        <p className="mb-4 text-sm text-gray-600 dark:text-gray-400" aria-live="polite">
          {total !== null
            ? isSearch
              ? `Знайдено ${total}`
              : `Показано ${items.length} з ${total}`
            : status === 'loading'
              ? 'Завантаження…'
              : null}
        </p>

        <PokemonGrid items={items} skeletonCount={isLoading ? PAGE_SIZE : 0} onSelect={open} />

        <div className="mt-8 flex flex-col items-center gap-3" aria-live="polite">
          {status === 'error' && (
            <div role="alert" className="flex flex-col items-center gap-3 text-center">
              <p className="text-sm text-red-700 dark:text-red-400">
                Не вдалося завантажити покемонів. Перевірте з'єднання й спробуйте ще раз.
              </p>
              <button
                type="button"
                onClick={retry}
                className="rounded-full bg-red-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
              >
                Спробувати ще
              </button>
            </div>
          )}

          {status === 'success' && hasMore && (
            <button
              type="button"
              onClick={loadMore}
              className="rounded-full bg-red-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
            >
              Завантажити ще
            </button>
          )}

          {status === 'success' && isSearch && total === 0 && (
            <p className="text-sm text-gray-600 dark:text-gray-400">Покемонів з імʼям «{query}» не знайдено.</p>
          )}

          {status === 'success' && !isSearch && !hasMore && (
            <p className="text-sm text-gray-500 dark:text-gray-400">Це всі покемони.</p>
          )}
        </div>
      </main>

      <footer className="py-6 text-center text-xs text-gray-500 dark:text-gray-400">
        Дані:{' '}
        <a
          href="https://pokeapi.co/"
          className="underline hover:text-gray-700 dark:hover:text-gray-200"
          target="_blank"
          rel="noreferrer"
        >
          PokeAPI
        </a>
      </footer>

      {/* Portalled to <body>, so it stays outside this inert page. */}
      <PokemonModal pokemonId={selectedId} onClose={close} onSelect={replace} />
    </div>
  )
}

export default App

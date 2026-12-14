import { useState } from 'react'
import { PokemonGrid } from './components/PokemonGrid'
import { SearchField } from './components/SearchField'
import { PAGE_SIZE, usePokemonCatalog } from './hooks/usePokemonCatalog'

function App() {
  const [query, setQuery] = useState('')
  const { items, total, hasMore, status, loadMore, retry } = usePokemonCatalog(query)
  const isLoading = status === 'loading'
  const isSearch = query !== ''

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-red-600 text-white shadow">
        <div className="mx-auto max-w-screen-2xl px-4 py-6 sm:px-6">
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Pokédex</h1>
          <p className="mt-1 text-sm text-red-100">Каталог покемонів із даними PokeAPI</p>
        </div>
      </header>

      <main className="mx-auto max-w-screen-2xl px-4 py-6 sm:px-6" aria-busy={isLoading}>
        <SearchField onSearch={setQuery} />

        <p className="mb-4 text-sm text-gray-600" aria-live="polite">
          {total !== null
            ? isSearch
              ? `Знайдено ${total}`
              : `Показано ${items.length} з ${total}`
            : status === 'loading'
              ? 'Завантаження…'
              : null}
        </p>

        <PokemonGrid items={items} skeletonCount={isLoading ? PAGE_SIZE : 0} />

        <div className="mt-8 flex flex-col items-center gap-3" aria-live="polite">
          {status === 'error' && (
            <div role="alert" className="flex flex-col items-center gap-3 text-center">
              <p className="text-sm text-red-700">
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
            <p className="text-sm text-gray-600">Покемонів з імʼям «{query}» не знайдено.</p>
          )}

          {status === 'success' && !isSearch && !hasMore && (
            <p className="text-sm text-gray-500">Це всі покемони.</p>
          )}
        </div>
      </main>

      <footer className="py-6 text-center text-xs text-gray-500">
        Дані:{' '}
        <a
          href="https://pokeapi.co/"
          className="underline hover:text-gray-700"
          target="_blank"
          rel="noreferrer"
        >
          PokeAPI
        </a>
      </footer>
    </div>
  )
}

export default App

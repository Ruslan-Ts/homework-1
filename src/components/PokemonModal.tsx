import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { usePokemonDetails } from '../hooks/usePokemonDetails'
import { PokemonDetailsView } from './PokemonDetails'
import { Skeleton } from './ui/skeleton'

/** Must match the 200ms of the *-out animations in index.css. */
const EXIT_MS = 200

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'

const prefersReducedMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

interface PokemonModalProps {
  /** null closes the dialog. */
  pokemonId: number | null
  onClose: () => void
  onSelect: (id: number) => void
}

/** Keeps the last Pokémon on screen while the exit animation plays. */
export function PokemonModal({ pokemonId, onClose, onSelect }: PokemonModalProps) {
  const [shownId, setShownId] = useState(pokemonId)
  const [closing, setClosing] = useState(false)

  if (pokemonId !== null && (pokemonId !== shownId || closing)) {
    setShownId(pokemonId)
    setClosing(false)
  } else if (pokemonId === null && shownId !== null && !closing) {
    setClosing(true)
  }

  useEffect(() => {
    if (!closing) return
    const timer = setTimeout(() => {
      setShownId(null)
      setClosing(false)
    }, prefersReducedMotion() ? 0 : EXIT_MS)
    return () => clearTimeout(timer)
  }, [closing])

  if (shownId === null) return null
  return createPortal(
    <ModalWindow id={shownId} closing={closing} onClose={onClose} onSelect={onSelect} />,
    document.body,
  )
}

interface ModalWindowProps {
  id: number
  closing: boolean
  onClose: () => void
  onSelect: (id: number) => void
}

function ModalWindow({ id, closing, onClose, onSelect }: ModalWindowProps) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const pressedOnBackdrop = useRef(false)
  const result = usePokemonDetails(id)

  // The element that opened the dialog, e.g. the card. Read during the first
  // render: once the page becomes inert after commit, the browser blurs it.
  const [opener] = useState(() => document.activeElement)

  // Return focus to it on close.
  useEffect(() => {
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [opener])

  // Focus the close button on open and after switching to another Pokémon.
  useEffect(() => {
    closeRef.current?.focus()
  }, [id])

  // Lock page scroll; the padding stops the page from shifting when the scrollbar goes.
  useEffect(() => {
    const { body, documentElement } = document
    const scrollbarWidth = window.innerWidth - documentElement.clientWidth
    const previous = { overflow: body.style.overflow, paddingRight: body.style.paddingRight }
    body.style.overflow = 'hidden'
    if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`
    return () => {
      body.style.overflow = previous.overflow
      body.style.paddingRight = previous.paddingRight
    }
  }, [])

  useEffect(() => {
    if (closing) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        // A held-down Esc repeats; only the first press closes.
        if (!event.repeat) onClose()
        return
      }
      if (event.key !== 'Tab' || !dialogRef.current) return
      // Focus trap: Tab and Shift+Tab go round inside the dialog.
      const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      const active = document.activeElement
      const outside = !dialogRef.current.contains(active)
      if (event.shiftKey && (active === first || outside)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (active === last || outside)) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [closing, onClose])

  return (
    <div
      data-testid="modal-backdrop"
      className={`fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center sm:p-4 motion-reduce:animate-none ${
        closing ? 'animate-backdrop-out' : 'animate-backdrop-in'
      }`}
      // Close only when the press also started on the backdrop, not on text selection from inside.
      onMouseDown={(event) => {
        pressedOnBackdrop.current = event.target === event.currentTarget
      }}
      onClick={(event) => {
        if (!closing && pressedOnBackdrop.current && event.target === event.currentTarget) onClose()
        pressedOnBackdrop.current = false
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-busy={result.status === 'loading'}
        className={`relative flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:max-w-[640px] sm:rounded-2xl dark:bg-gray-900 motion-reduce:animate-none ${
          closing ? 'animate-sheet-out sm:animate-dialog-out' : 'animate-sheet-in sm:animate-dialog-in'
        }`}
      >
        <button
          ref={closeRef}
          type="button"
          aria-label="Закрити"
          title="Закрити (Esc)"
          onClick={onClose}
          className="absolute top-3 right-3 z-10 flex size-10 cursor-pointer items-center justify-center rounded-full bg-white/90 text-2xl leading-none text-gray-700 shadow ring-1 ring-black/5 transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:bg-gray-900/90 dark:text-gray-200 dark:hover:bg-gray-900"
        >
          <span aria-hidden="true">×</span>
        </button>

        <div className="overflow-y-auto overscroll-contain">
          {result.status === 'success' && (
            <PokemonDetailsView key={result.details.id} details={result.details} titleId={titleId} onSelect={onSelect} />
          )}

          {result.status === 'loading' && (
            <div>
              <h2 id={titleId} className="sr-only">
                Завантаження…
              </h2>
              <Skeleton className="h-56 rounded-none sm:h-64" />
              <div className="space-y-3 p-5 sm:p-6">
                <Skeleton className="h-3 w-12 rounded" />
                <Skeleton className="h-7 w-1/2 rounded" />
                <Skeleton className="h-4 w-1/3 rounded" />
                <Skeleton className="h-16 rounded-lg" />
                <Skeleton className="h-24 rounded-lg" />
              </div>
            </div>
          )}

          {result.status === 'error' && (
            <div role="alert" className="flex flex-col items-center gap-3 px-6 pt-16 pb-10 text-center">
              <h2 id={titleId} className="text-lg font-bold text-gray-900 dark:text-gray-100">
                Не вдалося завантажити покемона
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Перевірте з'єднання або посилання й спробуйте ще раз.
              </p>
              <button
                type="button"
                onClick={result.retry}
                className="rounded-full bg-red-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
              >
                Спробувати ще
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

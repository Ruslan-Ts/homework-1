import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import type { Pokemon, PokemonDetails } from './types/pokemon'

function makePokemon(id: number, name: string): Pokemon {
  return {
    id,
    name,
    heightM: 0.3,
    weightKg: 6.5,
    types: ['normal'],
    stats: [{ name: 'hp', value: 55 }],
    imageUrl: null,
  }
}

// Eevee-like details with every optional field left out, as the API layer does for null.
function makeDetails(id: number, name: string): PokemonDetails {
  return {
    ...makePokemon(id, name),
    abilities: [
      { name: 'run-away', hidden: false },
      { name: 'anticipation', hidden: true },
    ],
    description: 'Its genetic makeup is unstable.',
    genus: 'Evolution Pokémon',
    generation: 'I',
    captureRate: 45,
    evolution: {
      id: 133,
      name: 'eevee',
      evolvesTo: [{ id: 134, name: 'vaporeon', evolvesTo: [] }],
    },
  }
}

const NAMES: Record<number, string> = { 133: 'eevee', 134: 'vaporeon' }

vi.mock('./api/pokeapi', () => ({
  fetchPokemonPage: vi.fn(async () => ({
    items: [makePokemon(133, 'eevee'), makePokemon(134, 'vaporeon')],
    total: 2,
    hasMore: false,
    nextOffset: 2,
  })),
  searchPokemonByName: vi.fn(),
  fetchPokemonDetails: vi.fn(async (id: number) => {
    if (!NAMES[id]) throw new Error('PokeAPI request failed: 404')
    return makeDetails(id, NAMES[id])
  }),
}))

beforeEach(() => {
  window.history.replaceState(null, '', '/')
})

afterEach(cleanup)

async function openEevee() {
  render(<App />)
  const cardButton = await screen.findByRole('button', { name: 'eevee' })
  fireEvent.click(cardButton)
  const dialog = await screen.findByRole('dialog', { name: 'eevee' })
  return { cardButton, dialog }
}

/** Closing waits for the exit animation, so let the timers run. */
async function finishClosing() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 300))
  })
}

describe('Pokémon details dialog', () => {
  it('opens from a card and shows the details', async () => {
    const { dialog } = await openEevee()

    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(within(dialog).getByText('Evolution Pokémon')).toBeTruthy()
    expect(within(dialog).getByText('Its genetic makeup is unstable.')).toBeTruthy()
    expect(within(dialog).getByText('прихована')).toBeTruthy()
  })

  it('has no undefined, null or empty fields', async () => {
    const { dialog } = await openEevee()

    expect(dialog.textContent).not.toMatch(/undefined|null|NaN/)
    // habitat and base experience are missing, so their rows are not shown.
    expect(within(dialog).queryByText('Середовище')).toBeNull()
    expect(within(dialog).queryByText('Базовий досвід')).toBeNull()
    // Units stay lower case: «0.3 м», not «0.3 М».
    expect(within(dialog).getByText('0.3 м').className).not.toContain('capitalize')
    // The bar of each stat is a decorative, aria-hidden dd.
    for (const dd of dialog.querySelectorAll('dd:not([aria-hidden])')) {
      expect(dd.textContent?.trim()).not.toBe('')
    }
  })

  it('moves focus to the close button and back to the card after closing', async () => {
    const { cardButton, dialog } = await openEevee()

    expect(document.activeElement).toBe(within(dialog).getByRole('button', { name: 'Закрити' }))

    fireEvent.click(within(dialog).getByRole('button', { name: 'Закрити' }))
    await finishClosing()

    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(cardButton)
  })

  it('closes on Escape', async () => {
    await openEevee()

    fireEvent.keyDown(document, { key: 'Escape' })
    await finishClosing()

    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('closes on a click outside the window, but not on a click inside it', async () => {
    const { dialog } = await openEevee()
    const backdrop = screen.getByTestId('modal-backdrop')

    fireEvent.mouseDown(dialog)
    fireEvent.mouseUp(dialog)
    fireEvent.click(dialog)
    await finishClosing()
    expect(screen.queryByRole('dialog')).not.toBeNull()

    // Text selection that starts inside and ends on the backdrop must not close it.
    fireEvent.mouseDown(dialog)
    fireEvent.mouseUp(backdrop)
    fireEvent.click(backdrop)
    await finishClosing()
    expect(screen.queryByRole('dialog')).not.toBeNull()

    fireEvent.mouseDown(backdrop)
    fireEvent.mouseUp(backdrop)
    fireEvent.click(backdrop)
    await finishClosing()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('keeps Tab focus inside the window', async () => {
    const { dialog } = await openEevee()
    const close = within(dialog).getByRole('button', { name: 'Закрити' })

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })

    expect(dialog.contains(document.activeElement)).toBe(true)
    expect(document.activeElement).not.toBe(close)
  })

  it('makes the page behind the window inert and locks scrolling', async () => {
    await openEevee()

    expect(document.querySelector('main')?.closest('[inert]')).not.toBeNull()
    expect(document.body.style.overflow).toBe('hidden')
  })
})

describe('Pokémon details URL', () => {
  it('writes the open Pokémon into ?pokemon= and removes it on close', async () => {
    const { dialog } = await openEevee()
    expect(window.location.search).toBe('?pokemon=133')

    fireEvent.click(within(dialog).getByRole('button', { name: 'Закрити' }))
    await finishClosing()

    expect(window.location.search).toBe('')
  })

  it('opens the dialog from ?pokemon= on load', async () => {
    window.history.replaceState(null, '', '/?pokemon=134')
    render(<App />)

    expect(await screen.findByRole('dialog', { name: 'vaporeon' })).toBeTruthy()
  })

  it('shows an error with a retry button for an unknown Pokémon', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    window.history.replaceState(null, '', '/?pokemon=99999')
    render(<App />)

    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByRole('button', { name: 'Спробувати ще' })).toBeTruthy()
  })

  it('goes back only once when Esc or × is pressed again before popstate', async () => {
    const back = vi.spyOn(window.history, 'back')
    const { dialog } = await openEevee()

    // history.back() is async, so these all arrive before popstate.
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.keyDown(document, { key: 'Escape', repeat: true })
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Закрити' }))
    await finishClosing()

    expect(back).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog')).toBeNull()
    back.mockRestore()
  })

  it('closes on browser Back (popstate)', async () => {
    await openEevee()

    act(() => {
      window.history.replaceState(null, '', '/')
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    await finishClosing()

    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('switches to an evolution stage without adding a history entry', async () => {
    const { dialog } = await openEevee()
    const length = window.history.length

    fireEvent.click(within(dialog).getByRole('button', { name: /vaporeon/ }))

    expect(await screen.findByRole('dialog', { name: 'vaporeon' })).toBeTruthy()
    expect(window.location.search).toBe('?pokemon=134')
    expect(window.history.length).toBe(length)
  })
})

import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import type { Pokemon } from './types/pokemon'

function makePokemon(id: number, name: string): Pokemon {
  return { id, name, heightM: 1, weightKg: 1, types: [], stats: [], imageUrl: null }
}

vi.mock('./api/pokeapi', () => ({
  fetchPokemonPage: vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))),
  // 3 names match, but one detail request failed, so only 2 cards loaded.
  searchPokemonByName: vi.fn(async () => ({
    items: [makePokemon(4, 'charmander'), makePokemon(6, 'charizard')],
    total: 3,
    hasMore: false,
    nextOffset: 3,
  })),
}))

afterEach(cleanup)

describe('App', () => {
  it('does not say it is loading after the first load failed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<App />)

    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.queryByText('Завантаження…')).toBeNull()
  })

  it('shows the number of name matches as "Знайдено N"', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<App />)

    fireEvent.change(screen.getByLabelText('Пошук за імʼям'), { target: { value: 'char' } })

    expect(await screen.findByText('Знайдено 3')).toBeTruthy()
    expect(screen.getAllByRole('article')).toHaveLength(2)
  })
})

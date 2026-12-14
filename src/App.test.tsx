import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'

vi.mock('./api/pokeapi', () => ({
  fetchPokemonPage: vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))),
}))

afterEach(cleanup)

describe('App', () => {
  it('does not say it is loading after the first load failed', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<App />)

    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(screen.queryByText('Завантаження…')).toBeNull()
  })
})

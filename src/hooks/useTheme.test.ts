import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { THEME_STORAGE_KEY, useTheme } from './useTheme'

const root = document.documentElement

afterEach(() => {
  localStorage.clear()
  root.classList.remove('dark')
})

describe('useTheme', () => {
  it('starts with the light theme when nothing is saved', () => {
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('light')
    expect(root.classList.contains('dark')).toBe(false)
  })

  it('restores a saved dark theme on the next mount (page reload)', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark')
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('dark')
    expect(root.classList.contains('dark')).toBe(true)
  })

  it('toggles the theme, saves it and updates the dark class', () => {
    const { result, unmount } = renderHook(() => useTheme())

    act(() => result.current.toggleTheme())
    expect(result.current.theme).toBe('dark')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark')
    expect(root.classList.contains('dark')).toBe(true)

    act(() => result.current.toggleTheme())
    expect(result.current.theme).toBe('light')
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light')
    expect(root.classList.contains('dark')).toBe(false)

    act(() => result.current.toggleTheme())
    unmount()
    const reloaded = renderHook(() => useTheme())
    expect(reloaded.result.current.theme).toBe('dark')
  })

  it('falls back to light for an unknown saved value', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'system')
    const { result } = renderHook(() => useTheme())
    expect(result.current.theme).toBe('light')
    expect(root.classList.contains('dark')).toBe(false)
  })
})

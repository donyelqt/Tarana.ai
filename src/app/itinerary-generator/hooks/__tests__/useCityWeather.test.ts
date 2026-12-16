import { renderHook, act } from '@testing-library/react'
import { useCityWeather } from '../useCityWeather'
import { fetchWeatherData } from '../../utils/weatherUtils'

jest.mock('../../utils/weatherUtils', () => ({
  fetchWeatherData: jest.fn(),
}))

const fetchMock = fetchWeatherData as jest.Mock
const weatherA = { city: 'A' }
const weatherB = { city: 'B' }

describe('useCityWeather', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('does not let a stale-city response overwrite the current city weather', async () => {
    let resolveA!: (value: unknown) => void
    let resolveB!: (value: unknown) => void
    fetchMock
      .mockReturnValueOnce(new Promise((resolve) => { resolveA = resolve }))
      .mockReturnValueOnce(new Promise((resolve) => { resolveB = resolve }))

    const { result, rerender } = renderHook(
      ({ city }: { city: string }) => useCityWeather(city),
      { initialProps: { city: 'baguio' } },
    )
    rerender({ city: 'cebu' })

    await act(async () => { resolveB(weatherB) })
    expect(result.current).toEqual(weatherB)

    await act(async () => { resolveA(weatherA) })
    expect(result.current).toEqual(weatherB)
  })

  it('ignores a response that resolves after unmount', async () => {
    let resolveFetch!: (value: unknown) => void
    fetchMock.mockReturnValueOnce(new Promise((resolve) => { resolveFetch = resolve }))

    const { result, unmount } = renderHook(() => useCityWeather('baguio'))
    unmount()

    await act(async () => { resolveFetch(weatherA) })
    expect(result.current).toBeNull()
  })
})

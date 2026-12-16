import { renderHook, act, waitFor } from '@testing-library/react'

const generateItineraryMock = jest.fn()
const fetchWeatherMock = jest.fn()
let mockGeneratedItinerary: unknown = null
const setGeneratedItineraryMock = jest.fn((value: unknown) => { mockGeneratedItinerary = value })
const setFormSnapshotMock = jest.fn()

jest.mock('@/app/itinerary-generator/hooks/useItineraryGenerator', () => ({
  useItineraryGenerator: () => ({
    generatedItinerary: mockGeneratedItinerary,
    handleGenerateItinerary: generateItineraryMock,
    handleSaveItinerary: jest.fn(),
    setGeneratedItinerary: setGeneratedItineraryMock,
    setFormSnapshot: setFormSnapshotMock,
    isOutOfCredits: false,
    isCheckingCredits: false,
    creditBalance: null,
  }),
}))

jest.mock('@/app/itinerary-generator/utils/weatherUtils', () => ({
  fetchWeatherData: (...args: unknown[]) => fetchWeatherMock(...args),
}))

jest.mock('@/lib/data/cityConfig', () => ({
  getCityCenter: (cityId: string) => ({
    lat: cityId === 'manila' ? 14.5995 : 16.4134,
    lon: cityId === 'manila' ? 120.9842 : 120.5934,
  }),
}))

import { usePlanMode } from '../usePlanMode'

const formData = {
  budget: '₱3,000 - ₱5,000/day',
  pax: '2',
  duration: '3 Days',
  dates: { start: undefined, end: undefined },
  selectedInterests: ['Nature & Scenery'],
  trafficAware: true,
  cityId: 'baguio' as const,
}

const clearWeather = {
  weather: [{ id: 800, main: 'Clear', description: 'clear sky', icon: '01d' }],
  main: { temp: 24, humidity: 60 },
}

describe('usePlanMode request body', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    generateItineraryMock.mockResolvedValue(undefined)
  })

  it('sends real weather for the generated city, never null', async () => {
    fetchWeatherMock.mockResolvedValue(clearWeather)
    const { result } = renderHook(() => usePlanMode())

    await act(async () => {
      await result.current.generate(formData)
    })

    expect(fetchWeatherMock).toHaveBeenCalledWith(16.4134, 120.5934)
    const weatherArg = generateItineraryMock.mock.calls[0][1]
    expect(weatherArg).toEqual(clearWeather)
    expect(weatherArg).not.toBeNull()

    const onWire = JSON.parse(JSON.stringify({ weatherData: weatherArg }))
    expect(onWire.weatherData).not.toBeNull()
  })

  it('omits the key entirely when the provider fails, instead of sending null', async () => {
    fetchWeatherMock.mockResolvedValue(null)
    const { result } = renderHook(() => usePlanMode())

    await act(async () => {
      await result.current.generate(formData)
    })

    await waitFor(() => expect(generateItineraryMock).toHaveBeenCalledTimes(1))
    expect(generateItineraryMock.mock.calls[0][1] ?? null).toBeNull()
  })

  it('scopes the weather lookup to the submitted city, not a default', async () => {
    fetchWeatherMock.mockResolvedValue(clearWeather)
    const { result } = renderHook(() => usePlanMode())

    await act(async () => {
      await result.current.generate({ ...formData, cityId: 'manila' })
    })

    expect(fetchWeatherMock).toHaveBeenCalledWith(14.5995, 120.9842)
  })

  it('still generates when the weather lookup rejects', async () => {
    fetchWeatherMock.mockRejectedValue(new Error('weather down'))
    const { result } = renderHook(() => usePlanMode())

    await act(async () => {
      await result.current.generate(formData)
    })

    await waitFor(() => expect(generateItineraryMock).toHaveBeenCalledTimes(1))
    expect(generateItineraryMock.mock.calls[0][1]).toBeNull()
  })
})

describe('usePlanMode generation lifecycle', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockGeneratedItinerary = null
    setGeneratedItineraryMock.mockClear()
    generateItineraryMock.mockResolvedValue(undefined)
  })

  it('ignores a second generate while the first is still fetching weather', async () => {
    let resolveWeather!: (value: unknown) => void
    fetchWeatherMock.mockReturnValueOnce(new Promise((resolve) => { resolveWeather = resolve }))
    const { result } = renderHook(() => usePlanMode())

    let first!: Promise<void>
    act(() => { first = result.current.generate(formData) })
    await act(async () => { await result.current.generate(formData) })
    await act(async () => { resolveWeather(clearWeather); await first })

    expect(generateItineraryMock).toHaveBeenCalledTimes(1)
  })

  it('does not generate after the plan is cleared during the weather fetch', async () => {
    let resolveWeather!: (value: unknown) => void
    fetchWeatherMock.mockReturnValueOnce(new Promise((resolve) => { resolveWeather = resolve }))
    const { result } = renderHook(() => usePlanMode())

    let pending!: Promise<void>
    act(() => { pending = result.current.generate(formData) })
    act(() => { result.current.clearPlan() })
    await act(async () => { resolveWeather(clearWeather); await pending })

    expect(generateItineraryMock).not.toHaveBeenCalled()
    expect(result.current.formSnapshot).toBeNull()
    expect(result.current.isGenerating).toBe(false)
  })

  it('does not resurrect the itinerary when cleared while generation is in flight', async () => {
    fetchWeatherMock.mockResolvedValue(clearWeather)
    let resolveGeneration!: () => void
    generateItineraryMock.mockImplementationOnce(
      (_formData: unknown, _weather: unknown, callbacks: { isCancelled?: () => boolean }) =>
        new Promise<void>((resolve) => {
          resolveGeneration = () => {
            if (!callbacks.isCancelled?.()) setGeneratedItineraryMock({ title: 'Late plan' })
            resolve()
          }
        }),
    )
    const { result, rerender } = renderHook(() => usePlanMode())

    let pending!: Promise<void>
    act(() => { pending = result.current.generate(formData) })
    await waitFor(() => expect(generateItineraryMock).toHaveBeenCalled())
    act(() => { result.current.clearPlan() })
    await act(async () => { resolveGeneration(); await pending })
    rerender()

    expect(result.current.itinerary).toBeNull()
  })

  it('clears the generator form snapshot when the plan is cleared', async () => {
    fetchWeatherMock.mockResolvedValue(clearWeather)
    const { result } = renderHook(() => usePlanMode())

    await act(async () => { await result.current.generate(formData) })
    setFormSnapshotMock.mockClear()
    act(() => { result.current.clearPlan() })

    expect(setFormSnapshotMock).toHaveBeenCalledWith(null)
    expect(result.current.formSnapshot).toBeNull()
  })
})
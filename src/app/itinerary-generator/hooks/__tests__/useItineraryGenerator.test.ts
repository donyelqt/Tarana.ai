import { renderHook, act } from '@testing-library/react'
import { useItineraryGenerator } from '../useItineraryGenerator'
import { generateItinerary } from '../../services/itineraryService'

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }),
}))

const toastMock = jest.fn()
jest.mock('@/components/ui/use-toast', () => ({
  useToast: () => ({ toast: toastMock }),
}))

jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: jest.fn() }),
}))

const refetchCreditsMock = jest.fn()
jest.mock('@/hooks/useCreditBalance', () => ({
  useCreditBalance: () => ({
    hasCredits: () => true,
    balance: null,
    refetch: refetchCreditsMock,
    isLoading: false,
    isLoaded: true,
  }),
}))

jest.mock('../../services/itineraryService', () => ({
  generateItinerary: jest.fn(),
  enhanceItinerary: (itinerary: unknown) => itinerary,
}))

jest.mock('@/lib/data/savedItineraries', () => ({
  getSavedItineraries: jest.fn(async () => []),
  saveItinerary: jest.fn(async () => ({ success: true })),
}))

jest.mock('../../../../../public', () => ({ burnham: '/burnham.jpg' }))

const generateMock = generateItinerary as jest.Mock

const formData = {
  budget: '₱3,000 - ₱5,000/day',
  pax: '2',
  duration: '3 Days',
  dates: { start: undefined, end: undefined },
  selectedInterests: ['Nature & Scenery'],
  trafficAware: true,
  cityId: 'baguio' as const,
}

describe('useItineraryGenerator cancellation guard', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('does not commit a generated itinerary after cancellation', async () => {
    let resolveGeneration!: (value: unknown) => void
    generateMock.mockReturnValueOnce(
      new Promise((resolve) => { resolveGeneration = resolve }),
    )
    const { result } = renderHook(() => useItineraryGenerator())

    let pending!: Promise<void>
    act(() => {
      pending = result.current.handleGenerateItinerary(formData, null, {
        isCancelled: () => true,
      })
    })
    await act(async () => {
      resolveGeneration({ itinerary: { title: 'Late plan', subtitle: '', items: [] }, error: null })
      await pending
    })

    expect(result.current.generatedItinerary).toBeNull()
    expect(refetchCreditsMock).not.toHaveBeenCalled()
  })

  it('does not commit the sample fallback after cancellation on service error', async () => {
    generateMock.mockResolvedValueOnce({ itinerary: null, error: 'boom' })
    const { result } = renderHook(() => useItineraryGenerator())

    await act(async () => {
      await result.current.handleGenerateItinerary(formData, null, {
        isCancelled: () => true,
      })
    })

    expect(result.current.generatedItinerary).toBeNull()
    expect(toastMock).not.toHaveBeenCalled()
  })

  it('commits the generated itinerary when not cancelled', async () => {
    const itinerary = { title: 'Baguio day', subtitle: '', items: [] }
    generateMock.mockResolvedValueOnce({ itinerary, error: null })
    const { result } = renderHook(() => useItineraryGenerator())

    await act(async () => {
      await result.current.handleGenerateItinerary(formData, null, {
        isCancelled: () => false,
      })
    })

    expect(result.current.generatedItinerary).toEqual(itinerary)
    expect(refetchCreditsMock).toHaveBeenCalledTimes(1)
  })

  it('commits the sample fallback with its toast on service error for baguio', async () => {
    generateMock.mockResolvedValueOnce({ itinerary: null, error: 'service down' })
    const { result } = renderHook(() => useItineraryGenerator())

    await act(async () => {
      await result.current.handleGenerateItinerary(formData, null, {})
    })

    expect(result.current.generatedItinerary).not.toBeNull()
    expect(result.current.generatedItinerary?.items.length).toBeGreaterThan(0)
    expect(toastMock).toHaveBeenCalledWith(expect.objectContaining({ title: 'Using Sample Data' }))
  })

  it('commits the empty fallback for a non-baguio city on service error', async () => {
    generateMock.mockResolvedValueOnce({ itinerary: null, error: 'service down' })
    const { result } = renderHook(() => useItineraryGenerator())

    await act(async () => {
      await result.current.handleGenerateItinerary({ ...formData, cityId: 'manila' as const }, null, {})
    })

    expect(result.current.generatedItinerary).toEqual({ title: '', subtitle: '', items: [] })
  })

  it('commits the sample fallback with the Error toast when generation throws', async () => {
    generateMock.mockRejectedValueOnce(new Error('network exploded'))
    const { result } = renderHook(() => useItineraryGenerator())

    await act(async () => {
      await result.current.handleGenerateItinerary(formData, null, {})
    })

    expect(result.current.generatedItinerary).not.toBeNull()
    expect(result.current.generatedItinerary?.items.length).toBeGreaterThan(0)
    expect(toastMock).toHaveBeenCalledWith(expect.objectContaining({ title: 'Error' }))
  })
})

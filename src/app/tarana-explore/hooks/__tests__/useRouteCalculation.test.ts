
import React from 'react'
import { renderHook, act } from '@testing-library/react'
import { useRouteCalculation } from '../useRouteCalculation'
import type { LocationPoint } from '@/types/route-optimization'

const fetchMock = global.fetch as unknown as jest.Mock

const ORIGIN: LocationPoint = {
  id: 'origin',
  name: 'Origin',
  address: 'Origin Addr',
  lat: 16.4088,
  lng: 120.5979,
}

const DESTINATION: LocationPoint = {
  id: 'destination',
  name: 'Destination',
  address: 'Destination Addr',
  lat: 16.4158,
  lng: 120.6122,
}

const PRIMARY_ROUTE = {
  id: 'route-123',
  summary: {
    lengthInMeters: 2_000,
    travelTimeInSeconds: 1_800,
    trafficDelayInSeconds: 0,
  },
  legs: [],
  geometry: {
    type: 'LineString',
    coordinates: [
      { lat: 16.4088, lng: 120.5979 },
      { lat: 16.4158, lng: 120.6122 },
    ],
  },
  instructions: [],
} as const

const INITIAL_TRAFFIC = {
  overallTrafficLevel: 'LOW',
  congestionScore: 20,
} as unknown as import('@/types/route-optimization').RouteTrafficAnalysis

const REFRESHED_TRAFFIC = {
  overallTrafficLevel: 'HIGH',
  congestionScore: 80,
} as unknown as import('@/types/route-optimization').RouteTrafficAnalysis

const StrictModeWrapper = ({ children }: { children: React.ReactNode }) =>
  React.createElement(React.StrictMode, null, children)

async function seedWithRoute(result: { current: ReturnType<typeof useRouteCalculation> }) {
  fetchMock.mockResolvedValueOnce({
    ok: true,
    json: async () => ({
      primaryRoute: PRIMARY_ROUTE,
      alternativeRoutes: [],
      trafficAnalysis: INITIAL_TRAFFIC,
    }),
  })
  await act(async () => {
    await result.current.calculate({
      origin: ORIGIN,
      destination: DESTINATION,
      preferences: { routeType: 'fastest', vehicleType: 'car' },
    } as never)
  })
  expect(result.current.state.currentRoute?.id).toBe('route-123')
  fetchMock.mockClear()
}

describe('useRouteCalculation.refreshTraffic', () => {
  beforeEach(() => {
    fetchMock.mockReset()
  })

  it('performs zero fetches when there is no current route', async () => {
    const { result } = renderHook(() => useRouteCalculation())
    expect(result.current.state.currentRoute).toBeNull()

    await act(async () => {
      await result.current.refreshTraffic()
    })

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('one invocation → exactly one fetch to the right URL (StrictMode-safe)', async () => {
    const { result } = renderHook(() => useRouteCalculation(), {
      wrapper: StrictModeWrapper,
    })
    await seedWithRoute(result)

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => REFRESHED_TRAFFIC,
    })

    await act(async () => {
      await result.current.refreshTraffic()
    })

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/routes/traffic-analysis/route-123',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          route: {
            id: PRIMARY_ROUTE.id,
            summary: { travelTimeInSeconds: PRIMARY_ROUTE.summary.travelTimeInSeconds },
            geometry: { coordinates: PRIMARY_ROUTE.geometry.coordinates },
          },
        }),
      }
    )
    expect(result.current.state.trafficConditions).toEqual(REFRESHED_TRAFFIC)
    expect(result.current.state.lastUpdated).not.toBeNull()
  })

  it('two invocations → exactly two fetches (no StrictMode doubling)', async () => {
    const { result } = renderHook(() => useRouteCalculation(), {
      wrapper: StrictModeWrapper,
    })
    await seedWithRoute(result)

    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => REFRESHED_TRAFFIC,
    })

    await act(async () => {
      await result.current.refreshTraffic()
    })
    await act(async () => {
      await result.current.refreshTraffic()
    })

    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('failed fetch leaves state untouched and does not throw', async () => {
    const { result } = renderHook(() => useRouteCalculation())
    await seedWithRoute(result)

    const beforeTraffic = result.current.state.trafficConditions
    const beforeUpdated = result.current.state.lastUpdated

    fetchMock.mockRejectedValueOnce(new Error('network down'))

    await expect(
      act(async () => {
        await result.current.refreshTraffic()
      }),
    ).resolves.not.toThrow()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(result.current.state.trafficConditions).toBe(beforeTraffic)
    expect(result.current.state.lastUpdated).toBe(beforeUpdated)
  })

  it('non-ok response leaves state untouched and does not throw', async () => {
    const { result } = renderHook(() => useRouteCalculation())
    await seedWithRoute(result)

    const beforeTraffic = result.current.state.trafficConditions

    fetchMock.mockResolvedValueOnce({ ok: false, json: async () => null })

    await expect(
      act(async () => {
        await result.current.refreshTraffic()
      }),
    ).resolves.not.toThrow()

    expect(result.current.state.trafficConditions).toBe(beforeTraffic)
  })
})

const request = {
  origin: ORIGIN,
  destination: DESTINATION,
  preferences: { routeType: 'fastest', vehicleType: 'car' },
} as never

describe('useRouteCalculation.calculate staleness', () => {
  beforeEach(() => {
    fetchMock.mockReset()
  })

  it('ignores a slow earlier response after a newer calculation wins', async () => {
    const { result } = renderHook(() => useRouteCalculation())
    let resolveFirst!: (value: unknown) => void
    const firstResponse = new Promise((resolve) => { resolveFirst = resolve })
    fetchMock
      .mockReturnValueOnce(firstResponse)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ primaryRoute: { ...PRIMARY_ROUTE, id: 'route-new' }, alternativeRoutes: [], trafficAnalysis: INITIAL_TRAFFIC }),
      })

    let firstCalc!: Promise<void>
    act(() => { firstCalc = result.current.calculate(request) })
    await act(async () => { await result.current.calculate(request) })
    expect(result.current.state.currentRoute?.id).toBe('route-new')

    await act(async () => {
      resolveFirst({ ok: true, json: async () => ({ primaryRoute: { ...PRIMARY_ROUTE, id: 'route-old' }, alternativeRoutes: [], trafficAnalysis: INITIAL_TRAFFIC }) })
      await firstCalc
    })
    expect(result.current.state.currentRoute?.id).toBe('route-new')
  })

  it('does not resurrect a route cleared while calculation was in flight', async () => {
    const { result } = renderHook(() => useRouteCalculation())
    let resolveFetch!: (value: unknown) => void
    const pending = new Promise((resolve) => { resolveFetch = resolve })
    fetchMock.mockReturnValueOnce(pending)

    let calc!: Promise<void>
    act(() => { calc = result.current.calculate(request) })
    act(() => { result.current.clear() })
    await act(async () => {
      resolveFetch({ ok: true, json: async () => ({ primaryRoute: PRIMARY_ROUTE, alternativeRoutes: [], trafficAnalysis: INITIAL_TRAFFIC }) })
      await calc
    })
    expect(result.current.state.currentRoute).toBeNull()
  })
})

describe('useRouteCalculation error surfacing', () => {
  beforeEach(() => {
    fetchMock.mockReset()
  })

  it('surfaces the server message for a cross-island failure instead of status text', async () => {
    const { result } = renderHook(() => useRouteCalculation())
    fetchMock.mockResolvedValueOnce({
      ok: false,
      statusText: 'Unprocessable Entity',
      json: async () => ({ error: 'No drivable route between these locations. A flight or ferry is required.' }),
    })

    await act(async () => {
      await result.current.calculate(request)
    })

    expect(result.current.state.error).toBe('No drivable route between these locations. A flight or ferry is required.')
    expect(result.current.state.currentRoute).toBeNull()
  })

  it('falls back to status text when the error body is not JSON', async () => {
    const { result } = renderHook(() => useRouteCalculation())
    fetchMock.mockResolvedValueOnce({
      ok: false,
      statusText: 'Internal Server Error',
      json: async () => { throw new SyntaxError('Unexpected token') },
    })

    await act(async () => {
      await result.current.calculate(request)
    })

    expect(result.current.state.error).toBe('Internal Server Error')
  })
})

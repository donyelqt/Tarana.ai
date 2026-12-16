import React from 'react'
import { render, waitFor, act } from '@testing-library/react'
import InteractiveRouteMap from '../InteractiveRouteMap'

process.env.NEXT_PUBLIC_TOMTOM_API_KEY = 'test-key'

const mockCreateTomTomMap = jest.fn()

const mockFakeMap = {
  remove: jest.fn(),
  fitBounds: jest.fn(),
  easeTo: jest.fn(),
  getStyle: jest.fn(() => ({ layers: [], sources: {} })),
  getLayer: jest.fn(() => undefined),
  getSource: jest.fn(() => undefined),
  addSource: jest.fn(),
  addLayer: jest.fn(),
  removeLayer: jest.fn(),
  removeSource: jest.fn(),
  getMarkers: jest.fn(() => []),
  getCanvas: jest.fn(() => ({ style: {} })),
  on: jest.fn(),
  resize: jest.fn(),
}

jest.mock('@/lib/integrations/tomtomMapUtils', () => ({
  createTomTomMap: (...args: unknown[]) => mockCreateTomTomMap(...args),
  getTomTomSDKStatus: jest.fn(() => ({ isLoaded: true, retryCount: 0, error: null })),
  resetTomTomService: jest.fn(),
  changeMapStyle: jest.fn(async () => mockFakeMap),
  MAP_STYLES: {},
  BAGUIO_CITY_COORDINATES: [120.595, 16.4093],
  ZOOM_LEVELS: { STREET: 16, CITY: 12, DISTRICT: 14, BUILDING: 18, WORLD: 2 },
  DEFAULT_MAP_PITCH: 0,
}))

jest.mock('../RouteAnalysisLoader', () => () => null)

const popupHtmls: string[] = []
class FakePopup {
  setHTML(html: string) { popupHtmls.push(html); return this }
}
class FakeMarker {
  setLngLat() { return this }
  setPopup() { return this }
  addTo() { return this }
  remove() {}
}

function routeWithLegs(id: string, coords: [number, number][]) {
  return {
    id,
    legs: [
      {
        geometry: {
          coordinates: coords.map(([lat, lng]) => ({ lat, lng })),
        },
      },
    ],
  } as never
}

const ORIGIN = { id: 'o', name: 'Old Name', address: 'Old Address', lat: 16.41, lng: 120.6 }

beforeAll(() => {
  ;(window as any).tt = { Marker: FakeMarker, Popup: FakePopup, LngLatBounds: class { extend() {} } }
})

beforeEach(() => {
  jest.clearAllMocks()
  popupHtmls.length = 0
  mockCreateTomTomMap.mockResolvedValue(mockFakeMap)
})

describe('InteractiveRouteMap replot freshness', () => {
  it('replots when route geometry changes under the same route id', async () => {
    const first = routeWithLegs('r1', [[16.41, 120.6], [16.42, 120.61]])
    const second = routeWithLegs('r1', [[16.5, 120.7], [16.51, 120.71]])
    const { rerender } = render(
      <InteractiveRouteMap
        currentRoute={first}
        alternativeRoutes={[]}
        origin={null}
        destination={null}
        waypoints={[]}
        isLoading={false}
      />,
    )
    await waitFor(() => expect(mockFakeMap.addSource).toHaveBeenCalled())
    const callsAfterFirst = mockFakeMap.addSource.mock.calls.length

    rerender(
      <InteractiveRouteMap
        currentRoute={second}
        alternativeRoutes={[]}
        origin={null}
        destination={null}
        waypoints={[]}
        isLoading={false}
      />,
    )

    await waitFor(() =>
      expect(mockFakeMap.addSource.mock.calls.length).toBeGreaterThan(callsAfterFirst),
    )
    const lastData = mockFakeMap.addSource.mock.calls.at(-1)?.[1]?.data
    expect(lastData.geometry.coordinates).toEqual([[120.7, 16.5], [120.71, 16.51]])
  })

  it('rebuilds the origin popup when the name changes at the same coordinates', async () => {
    const { rerender } = render(
      <InteractiveRouteMap
        currentRoute={null}
        alternativeRoutes={[]}
        origin={ORIGIN as never}
        destination={null}
        waypoints={[]}
        isLoading={false}
      />,
    )
    await waitFor(() => expect(popupHtmls.some((h) => h.includes('Old Name'))).toBe(true))
    const countAfterFirst = popupHtmls.length

    rerender(
      <InteractiveRouteMap
        currentRoute={null}
        alternativeRoutes={[]}
        origin={{ ...ORIGIN, name: 'New Name', address: 'New Address' } as never}
        destination={null}
        waypoints={[]}
        isLoading={false}
      />,
    )

    await waitFor(() =>
      expect(popupHtmls.slice(countAfterFirst).some((h) => h.includes('New Name'))).toBe(true),
    )
  })

  it('routes layer clicks to the latest onRouteSelect callback', async () => {
    const firstSelect = jest.fn()
    const secondSelect = jest.fn()
    const route = routeWithLegs('alt-1', [[16.41, 120.6], [16.42, 120.61]])
    const { rerender } = render(
      <InteractiveRouteMap
        currentRoute={null}
        alternativeRoutes={[route]}
        origin={null}
        destination={null}
        waypoints={[]}
        isLoading={false}
        onRouteSelect={firstSelect}
      />,
    )
    await waitFor(() =>
      expect(mockFakeMap.on.mock.calls.some((c) => c[0] === 'click' && c[1] === 'route-alt-0')).toBe(true),
    )

    rerender(
      <InteractiveRouteMap
        currentRoute={null}
        alternativeRoutes={[route]}
        origin={null}
        destination={null}
        waypoints={[]}
        isLoading={false}
        onRouteSelect={secondSelect}
      />,
    )

    const clickHandlers = mockFakeMap.on.mock.calls.filter(
      (c) => c[0] === 'click' && c[1] === 'route-alt-0',
    )
    const latestHandler = clickHandlers.at(-1)?.[2] as () => void
    await act(async () => { latestHandler() })

    expect(secondSelect).toHaveBeenCalledWith('alt-1')
    expect(firstSelect).not.toHaveBeenCalled()
  })
})

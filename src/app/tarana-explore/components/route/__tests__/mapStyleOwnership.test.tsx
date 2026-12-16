import React from 'react'
import { render, waitFor, act, screen, fireEvent } from '@testing-library/react'
import InteractiveRouteMap from '../InteractiveRouteMap'
import type { MapStyle } from '@/lib/integrations/tomtomMapUtils'

process.env.NEXT_PUBLIC_TOMTOM_API_KEY = 'test-key'

const mockCreateTomTomMap = jest.fn()
const mockChangeMapStyle = jest.fn()

function fakeMap() {
  return {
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
}

jest.mock('@/lib/integrations/tomtomMapUtils', () => ({
  createTomTomMap: (...args: unknown[]) => mockCreateTomTomMap(...args),
  getTomTomSDKStatus: jest.fn(() => ({ isLoaded: true, retryCount: 0, error: null })),
  resetTomTomService: jest.fn(),
  changeMapStyle: (...args: unknown[]) => mockChangeMapStyle(...args),
  MAP_STYLES: {},
  BAGUIO_CITY_COORDINATES: [120.595, 16.4093],
  ZOOM_LEVELS: { STREET: 16, CITY: 12, DISTRICT: 14, BUILDING: 18, WORLD: 2 },
  DEFAULT_MAP_PITCH: 0,
}))

jest.mock('../RouteAnalysisLoader', () => () => null)

beforeAll(() => {
  ;(window as any).tt = undefined
})

beforeEach(() => {
  jest.clearAllMocks()
  mockCreateTomTomMap.mockResolvedValue(fakeMap())
  mockChangeMapStyle.mockResolvedValue(fakeMap())
})

function renderMap(
  style: MapStyle,
  onStyleChange = jest.fn(),
  styleControlRef: React.MutableRefObject<{ changeStyle: (s: MapStyle) => void } | null> = { current: null },
) {
  const utils = render(
    <InteractiveRouteMap
      currentRoute={null}
      alternativeRoutes={[]}
      origin={null}
      destination={null}
      waypoints={[]}
      isLoading={false}
      currentMapStyle={style}
      onStyleChange={onStyleChange}
      styleControlRef={styleControlRef}
    />,
  )
  return { ...utils, onStyleChange, styleControlRef }
}

describe('InteractiveRouteMap style ownership', () => {
  it('applies a style change made directly through the prop after load', async () => {
    const { rerender } = renderMap('main')
    await waitFor(() => expect(mockCreateTomTomMap).toHaveBeenCalled())
    await act(async () => {})

    const controlRef: React.MutableRefObject<{ changeStyle: (s: MapStyle) => void } | null> = { current: null }
    rerender(
      <InteractiveRouteMap
        currentRoute={null}
        alternativeRoutes={[]}
        origin={null}
        destination={null}
        waypoints={[]}
        isLoading={false}
        currentMapStyle={'satellite' as MapStyle}
        onStyleChange={jest.fn()}
        styleControlRef={controlRef}
      />,
    )

    await waitFor(() =>
      expect(mockChangeMapStyle.mock.calls.some((c) => c[1] === 'satellite')).toBe(true),
    )
  })

  it('recreates the committed style when retrying after a failed switch', async () => {
    const onStyleChange = jest.fn()
    const controlRef: React.MutableRefObject<{ changeStyle: (s: MapStyle) => void } | null> = { current: null }
    const { rerender } = renderMap('main', onStyleChange, controlRef)
    await waitFor(() => expect(mockCreateTomTomMap).toHaveBeenCalled())
    await act(async () => {})

    await act(async () => { controlRef.current?.changeStyle('satellite') })
    expect(onStyleChange).toHaveBeenCalledWith('satellite')

    rerender(
      <InteractiveRouteMap
        currentRoute={null}
        alternativeRoutes={[]}
        origin={null}
        destination={null}
        waypoints={[]}
        isLoading={false}
        currentMapStyle={'satellite' as MapStyle}
        onStyleChange={onStyleChange}
        styleControlRef={controlRef}
      />,
    )

    mockChangeMapStyle.mockRejectedValueOnce(new Error('style switch failed'))
    await act(async () => { controlRef.current?.changeStyle('main') })

    const retryButton = await screen.findByRole('button', { name: /retry/i })
    mockCreateTomTomMap.mockClear()
    await act(async () => { fireEvent.click(retryButton) })

    await waitFor(() => expect(mockCreateTomTomMap).toHaveBeenCalled())
    expect(mockCreateTomTomMap.mock.calls[0][0].style).toBe('satellite')
  })
})

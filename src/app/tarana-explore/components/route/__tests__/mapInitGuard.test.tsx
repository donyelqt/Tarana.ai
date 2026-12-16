import React from 'react'
import { render, waitFor } from '@testing-library/react'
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

describe('InteractiveRouteMap initialization', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('creates the map only once when effects run twice before creation resolves', async () => {
    let resolveCreate!: (value: unknown) => void
    mockCreateTomTomMap.mockImplementation(
      () => new Promise((resolve) => { resolveCreate = resolve }),
    )

    render(
      <React.StrictMode>
        <InteractiveRouteMap
          currentRoute={null}
          alternativeRoutes={[]}
          origin={null}
          destination={null}
          waypoints={[]}
          isLoading={false}
        />
      </React.StrictMode>,
    )

    await waitFor(() => expect(mockCreateTomTomMap).toHaveBeenCalled())
    resolveCreate(mockFakeMap)

    expect(mockCreateTomTomMap).toHaveBeenCalledTimes(1)
  })
})

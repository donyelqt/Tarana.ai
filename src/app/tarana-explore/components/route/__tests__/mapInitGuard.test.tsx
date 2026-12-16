import React from 'react'
import { render, waitFor, fireEvent, screen, act } from '@testing-library/react'
import InteractiveRouteMap from '../InteractiveRouteMap'

process.env.NEXT_PUBLIC_TOMTOM_API_KEY = 'test-key'

const mockCreateTomTomMap = jest.fn()
jest.mock('../RouteAnalysisLoader', () => () => null)
const mockGetStatus = jest.fn()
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
  getTomTomSDKStatus: (...args: unknown[]) => mockGetStatus(...args),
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
    mockGetStatus.mockReturnValue({ isLoaded: true, retryCount: 0, error: null })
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

const baseProps = {
  currentRoute: null,
  alternativeRoutes: [],
  origin: null,
  destination: null,
  waypoints: [],
  isLoading: false,
} 

describe('InteractiveRouteMap retry timers', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    jest.clearAllMocks()
    mockGetStatus.mockReturnValue({ isLoaded: true, retryCount: 0, error: null })
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('clears the retry-loop timer on unmount', async () => {
    mockGetStatus.mockReturnValue({ isLoaded: false, retryCount: 0, error: 'sdk failed to load' })
    const { unmount } = render(<InteractiveRouteMap {...baseProps} />)
    await act(async () => {})
    const mountedCount = jest.getTimerCount()
    expect(jest.getTimerCount()).toBe(mountedCount)
    unmount()
    expect(jest.getTimerCount()).toBe(mountedCount - 1)

    await act(async () => { jest.advanceTimersByTime(5000) })
    expect(mockGetStatus).toHaveBeenCalledTimes(1)
    expect(mockCreateTomTomMap).not.toHaveBeenCalled()
  })

  it('clears the manual retry timer on unmount and still retries when mounted', async () => {
    mockCreateTomTomMap.mockRejectedValueOnce(new Error('create failed'))
    render(<InteractiveRouteMap {...baseProps} />)
    await act(async () => {})
    const beforeClickCount = jest.getTimerCount()
    const retryButton = screen.getByRole('button', { name: /retry/i })
    fireEvent.click(retryButton)
    expect(jest.getTimerCount()).toBe(beforeClickCount + 1)

    mockCreateTomTomMap.mockResolvedValue(mockFakeMap)
    await act(async () => { jest.advanceTimersByTime(100) })
    expect(mockCreateTomTomMap).toHaveBeenCalledTimes(2)
  })

  it('clears the manual retry timer when unmounted before it fires', async () => {
    mockCreateTomTomMap.mockRejectedValueOnce(new Error('create failed'))
    const { unmount } = render(<InteractiveRouteMap {...baseProps} />)
    await act(async () => {})

    const retryButton = screen.getByRole('button', { name: /retry/i })
    fireEvent.click(retryButton)
    const afterClickCount = jest.getTimerCount()
    unmount()

    expect(jest.getTimerCount()).toBe(afterClickCount - 1)
    await act(async () => { jest.advanceTimersByTime(1000) })
    expect(mockCreateTomTomMap).toHaveBeenCalledTimes(1)
  })

  it('removes a map that finishes creating after unmount', async () => {
    let resolveCreate!: (value: unknown) => void
    mockCreateTomTomMap.mockImplementationOnce(
      () => new Promise((resolve) => { resolveCreate = resolve }),
    )
    const { unmount } = render(<InteractiveRouteMap {...baseProps} />)
    unmount()

    const orphanMap = { ...mockFakeMap, remove: jest.fn() }
    await act(async () => { resolveCreate(orphanMap) })

    expect(orphanMap.remove).toHaveBeenCalledTimes(1)
  })
})

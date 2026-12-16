import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import ItineraryMap from '../ItineraryMap'
import { createTomTomMap } from '@/lib/integrations/tomtomMapUtils'

jest.mock('@/lib/integrations/tomtomMapUtils', () => ({
  createTomTomMap: jest.fn(),
  calculateOptimalMapView: () => ({ center: [120.6, 16.41], zoom: 12 }),
  ZOOM_LEVELS: { WORLD: 2, BUILDING: 18 },
}))

const createMock = createTomTomMap as jest.Mock

function fakeMap() {
  return {
    remove: jest.fn(),
    fitBounds: jest.fn(),
    getLayer: jest.fn(() => undefined),
    getSource: jest.fn(() => undefined),
    addSource: jest.fn(),
    addLayer: jest.fn(),
  }
}

class FakeMarker {
  setLngLat() { return this }
  addTo() { return this }
  remove() {}
}

beforeAll(() => {
  process.env.NEXT_PUBLIC_TOMTOM_API_KEY = 'test-key'
  ;(window as any).tt = { Marker: FakeMarker, LngLatBounds: class { extend() {} } }
})

beforeEach(() => {
  jest.clearAllMocks()
})

describe('ItineraryMap error recovery', () => {
  it('retries map creation when activities change after a failed load', async () => {
    createMock.mockRejectedValueOnce(new Error('tomtom down'))
    createMock.mockResolvedValue(fakeMap())

    const { rerender } = render(
      <ItineraryMap activities={[{ title: 'A', lat: 16.41, lon: 120.6 }]} />,
    )
    expect(await screen.findByText('tomtom down')).toBeInTheDocument()

    rerender(<ItineraryMap activities={[{ title: 'B', lat: 16.42, lon: 120.61 }]} />)

    await waitFor(() => expect(createMock).toHaveBeenCalledTimes(2))
    expect(screen.queryByText('tomtom down')).not.toBeInTheDocument()
  })

  it('removes a map that finishes creating after unmount', async () => {
    const map = fakeMap()
    let resolveCreate!: (value: unknown) => void
    createMock.mockReturnValueOnce(new Promise((resolve) => { resolveCreate = resolve }))

    const { unmount } = render(
      <ItineraryMap activities={[{ title: 'A', lat: 16.41, lon: 120.6 }]} />,
    )
    unmount()
    resolveCreate(map)

    await waitFor(() => expect(map.remove).toHaveBeenCalledTimes(1))
  })
})

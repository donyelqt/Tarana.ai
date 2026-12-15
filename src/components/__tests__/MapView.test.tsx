import { render, screen, fireEvent } from '@testing-library/react'
import MapView from '../MapView'

const pushMock = jest.fn()

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
}))

jest.mock('@/lib/integrations/tomtomMapUtils', () => ({
  BAGUIO_CITY_COORDINATES: [120.595, 16.4093],
  ZOOM_LEVELS: { STREET: 16, CITY: 12, BUILDING: 18 },
  createTomTomMap: jest.fn(async () => ({ remove: jest.fn(), resize: jest.fn() })),
  loadTomTomSDK: jest.fn(async () => undefined),
}))

describe('MapView explore redirect', () => {
  beforeEach(() => {
    pushMock.mockClear()
    process.env.NEXT_PUBLIC_TOMTOM_API_KEY = 'test-key'
    const chain = {
      setLngLat: jest.fn().mockReturnThis(),
      setHTML: jest.fn().mockReturnThis(),
      addTo: jest.fn().mockReturnThis(),
    }
    window.tt = {
      Marker: jest.fn(() => chain),
      Popup: jest.fn(() => chain),
    }
  })

  it('routes to Tarana Explore at the place coordinates instead of opening external TomTom', async () => {
    const openSpy = jest.spyOn(window, 'open').mockImplementation(() => null)
    render(
      <MapView
        title="Wright Park"
        address="Baguio City, Philippines"
        lat={16.4093}
        lng={120.595}
      />
    )

    fireEvent.click(await screen.findByRole('button', { name: /open in tarana explore/i }))

    expect(pushMock).toHaveBeenCalledWith(
      '/tarana-explore?to=Wright%20Park&toLat=16.4093&toLon=120.595'
    )
    expect(openSpy).not.toHaveBeenCalled()
    openSpy.mockRestore()
  })

  it('carries the place photo as the explore image param when provided', async () => {
    render(
      <MapView
        title="Wright Park"
        address="Baguio City, Philippines"
        lat={16.4093}
        lng={120.595}
        imageSrc="/images/wright-park.jpg"
      />
    )

    fireEvent.click(await screen.findByRole('button', { name: /open in tarana explore/i }))

    expect(pushMock).toHaveBeenCalledWith(
      '/tarana-explore?to=Wright%20Park&toLat=16.4093&toLon=120.595&img=%2Fimages%2Fwright-park.jpg'
    )
  })
})

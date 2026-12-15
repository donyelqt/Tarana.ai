import { render, screen, fireEvent } from '@testing-library/react'
import PlaceDetail from '../PlaceDetail'

const captured: { imageSrc?: string } = {}

jest.mock('../MapView', () => ({
  __esModule: true,
  default: (props: { imageSrc?: string }) => {
    captured.imageSrc = props.imageSrc
    return <div data-testid="map-view" />
  },
}))

jest.mock('../Reviews', () => ({
  __esModule: true,
  default: () => null,
}))

const place = {
  id: 'wright-park',
  name: 'Wright Park',
  rating: 4.5,
  totalReviews: 12,
  description: 'Horse riding park in Baguio.',
  address: 'Baguio City, Philippines',
  location: { lat: 16.4093, lng: 120.595 },
  images: ['/images/wright-park.jpg'],
  amenities: [],
  reviews: [],
}

describe('PlaceDetail explore photo', () => {
  it('passes the first place photo to the map redirect', () => {
    render(<PlaceDetail place={place} initialTab="map" />)
    expect(screen.getByTestId('map-view')).toBeTruthy()
    expect(captured.imageSrc).toBe('/images/wright-park.jpg')
    fireEvent.click(screen.getByRole('button', { name: /view on map/i }))
    expect(captured.imageSrc).toBe('/images/wright-park.jpg')
  })
})

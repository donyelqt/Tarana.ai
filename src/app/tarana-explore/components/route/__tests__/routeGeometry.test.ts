import { extractRouteCoordinates, toRouteLineFeature, routeGeometryFingerprint } from '../routeGeometry'

describe('extractRouteCoordinates', () => {
  it('flattens leg geometries into lng-lat pairs', () => {
    const legs = [
      { geometry: { coordinates: [{ lat: 16.41, lng: 120.6 }, { lat: 16.42, lng: 120.61 }] } },
      { geometry: { coordinates: [{ lat: 16.43, lng: 120.62 }] } },
    ] as never
    expect(extractRouteCoordinates(legs)).toEqual([
      [120.6, 16.41],
      [120.61, 16.42],
      [120.62, 16.43],
    ])
  })

  it('drops legs without geometry and coordinates with NaN values', () => {
    const legs = [
      {},
      { geometry: { coordinates: [{ lat: Number.NaN, lng: 120.6 }, { lat: 16.42, lng: 120.61 }] } },
    ] as never
    expect(extractRouteCoordinates(legs)).toEqual([[120.61, 16.42]])
  })

  it('returns an empty array for an empty leg list', () => {
    expect(extractRouteCoordinates([])).toEqual([])
  })
})

describe('toRouteLineFeature', () => {
  it('builds a LineString feature carrying the route id', () => {
    expect(toRouteLineFeature([[120.6, 16.41]], 'route-1')).toEqual({
      type: 'Feature',
      properties: { routeId: 'route-1' },
      geometry: { type: 'LineString', coordinates: [[120.6, 16.41]] },
    })
  })
})

describe('routeGeometryFingerprint', () => {
  it('returns an empty fingerprint for nullish or legs-less routes', () => {
    expect(routeGeometryFingerprint(null)).toBe('')
    expect(routeGeometryFingerprint(undefined)).toBe('')
    expect(routeGeometryFingerprint({} as never)).toBe('')
  })

  it('changes when leg coordinates change', () => {
    const first = { legs: [{ geometry: { coordinates: [{ lat: 16.41, lng: 120.6 }] } }] } as never
    const second = { legs: [{ geometry: { coordinates: [{ lat: 16.42, lng: 120.6 }] } }] } as never
    expect(routeGeometryFingerprint(first)).not.toBe(routeGeometryFingerprint(second))
  })
})

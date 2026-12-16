import { clearPlottedMapState } from '../teardown'

function fakeMap(overrides: Record<string, unknown> = {}) {
  return {
    getStyle: jest.fn(() => ({
      layers: [
        { id: 'route-primary' },
        { id: 'route-alt-0' },
        { id: 'route-primary-glow-outer' },
        { id: 'basemap-water' },
      ],
      sources: {
        'route-primary': {},
        'route-alt-0': {},
        basemap: {},
      },
    })),
    removeLayer: jest.fn(),
    removeSource: jest.fn(),
    getMarkers: jest.fn(() => []),
    ...overrides,
  }
}

describe('clearPlottedMapState', () => {
  it('removes tracked and remaining markers and clears the ref', () => {
    const tracked = { remove: jest.fn() }
    const remaining = { remove: jest.fn() }
    const markersRef = { current: [tracked] }
    const map = fakeMap({ getMarkers: jest.fn(() => [remaining]) })

    clearPlottedMapState(map as never, markersRef as never)

    expect(tracked.remove).toHaveBeenCalledTimes(1)
    expect(remaining.remove).toHaveBeenCalledTimes(1)
    expect(markersRef.current).toEqual([])
  })

  it('removes only route and glow layers and route sources', () => {
    const map = fakeMap()
    clearPlottedMapState(map as never, { current: [] } as never)

    expect(map.removeLayer.mock.calls.map((c) => c[0])).toEqual([
      'route-primary',
      'route-alt-0',
      'route-primary-glow-outer',
    ])
    expect(map.removeSource.mock.calls.map((c) => c[0])).toEqual([
      'route-primary',
      'route-alt-0',
    ])
  })

  it('continues past a throwing removeLayer', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {})
    const map = fakeMap()
    ;(map.removeLayer as jest.Mock).mockImplementation((id: string) => {
      if (id === 'route-primary') throw new Error('boom')
    })

    expect(() => clearPlottedMapState(map as never, { current: [] } as never)).not.toThrow()
    expect(map.removeLayer).toHaveBeenCalledWith('route-alt-0')
    warn.mockRestore()
  })
})

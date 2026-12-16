export interface PlottableMap {
  getStyle(): { layers?: { id: string }[]; sources?: Record<string, unknown> } | undefined
  removeLayer(id: string): void
  removeSource(id: string): void
  getMarkers?: () => { remove(): void }[]
}

export interface MarkerListRef {
  current: { remove(): void }[]
}

export function clearPlottedMapState(map: PlottableMap, markersRef: MarkerListRef): void {
  try {
    if (markersRef.current.length > 0) {
      markersRef.current.forEach((marker) => {
        try {
          marker.remove()
        } catch (error) {
          console.warn('Failed to remove marker:', error)
        }
      })
      markersRef.current = []
    }

    try {
      const remainingMarkers = map.getMarkers?.() || []
      remainingMarkers.forEach((marker) => marker.remove())
    } catch (e) {
    }

    try {
      const style = map.getStyle()
      if (style && style.layers) {
        style.layers.forEach((layer) => {
          if (layer.id.startsWith('route-') || layer.id.includes('glow')) {
            try {
              map.removeLayer(layer.id)
            } catch (e) {
              console.warn(`Failed to remove layer ${layer.id}:`, e)
            }
          }
        })
      }

      if (style && style.sources) {
        Object.keys(style.sources).forEach((sourceId: string) => {
          if (sourceId.startsWith('route-')) {
            try {
              map.removeSource(sourceId)
            } catch (e) {
              console.warn(`Failed to remove source ${sourceId}:`, e)
            }
          }
        })
      }
    } catch (scanError) {
      console.warn('Error scanning/removing layers:', scanError)
    }
  } catch (error) {
    console.warn('Error during map cleanup:', error)
  }
}

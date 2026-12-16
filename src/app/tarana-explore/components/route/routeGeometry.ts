import type { RouteData, RouteLeg } from '@/types/route-optimization'

type LegGeometrySource = Pick<RouteLeg, 'geometry'>

export function extractRouteCoordinates(legs: readonly LegGeometrySource[]): number[][] {
  return legs
    .flatMap((leg) =>
      leg.geometry?.coordinates?.map((coord) => [coord.lng, coord.lat]) || [],
    )
    .filter((coord) => coord.length === 2 && !isNaN(coord[0]) && !isNaN(coord[1]))
}

export function routeGeometryFingerprint(route: Pick<RouteData, 'legs'> | null | undefined): string {
  if (!route || !Array.isArray(route.legs)) return ''
  return extractRouteCoordinates(route.legs)
    .map(([lng, lat]) => `${lng},${lat}`)
    .join(';')
}

export function toRouteLineFeature(coordinates: number[][], routeId: string) {
  return {
    type: 'Feature' as const,
    properties: { routeId },
    geometry: { type: 'LineString' as const, coordinates },
  }
}

export interface RouteSummaryLike {
  summary: {
    lengthInMeters: number
    travelTimeInSeconds: number
  }
}

export function formatRouteDistance(meters: number): string | null {
  if (!Number.isFinite(meters) || meters <= 0) return null
  if (meters < 1000) return `${Math.round(meters)} m`
  return `${(meters / 1000).toFixed(1)} km`
}

export function formatRouteDuration(seconds: number): string | null {
  if (!Number.isFinite(seconds) || seconds <= 0) return null
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${h}h ${m}m`
}

export function formatRouteSummary(route: RouteSummaryLike | null): string | null {
  if (!route?.summary) return null
  const { lengthInMeters, travelTimeInSeconds } = route.summary
  if (!Number.isFinite(lengthInMeters) || !Number.isFinite(travelTimeInSeconds)) return null
  const distance =
    lengthInMeters >= 1000
      ? `${(lengthInMeters / 1000).toFixed(1)} km`
      : `${Math.round(lengthInMeters)} m`
  return `${distance} · ${Math.round(travelTimeInSeconds / 60)} min drive`
}

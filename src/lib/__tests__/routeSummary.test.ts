import {
  formatRouteDistance,
  formatRouteDuration,
  formatRouteSummary,
} from '@/lib/routeSummary'

describe('formatRouteDistance', () => {
  it('formats metres under one kilometre', () => {
    expect(formatRouteDistance(850)).toBe('850 m')
  })

  it('formats kilometres with one decimal', () => {
    expect(formatRouteDistance(12_300)).toBe('12.3 km')
  })

  it('returns null for zero, negative, and non-finite input', () => {
    expect(formatRouteDistance(0)).toBeNull()
    expect(formatRouteDistance(-5)).toBeNull()
    expect(formatRouteDistance(Number.NaN)).toBeNull()
    expect(formatRouteDistance(Number.POSITIVE_INFINITY)).toBeNull()
  })
})

describe('formatRouteDuration', () => {
  it('formats minutes under an hour', () => {
    expect(formatRouteDuration(1_500)).toBe('25 min')
    expect(formatRouteDuration(300)).toBe('5 min')
  })

  it('formats hours and minutes over an hour', () => {
    expect(formatRouteDuration(3_900)).toBe('1h 5m')
  })

  it('returns null for zero, negative, and non-finite input', () => {
    expect(formatRouteDuration(0)).toBeNull()
    expect(formatRouteDuration(-1)).toBeNull()
    expect(formatRouteDuration(Number.NaN)).toBeNull()
  })
})

describe('formatRouteSummary', () => {
  it('joins distance and drive minutes', () => {
    expect(
      formatRouteSummary({ summary: { lengthInMeters: 12_300, travelTimeInSeconds: 1_500 } }),
    ).toBe('12.3 km · 25 min drive')
  })

  it('uses metres under one kilometre', () => {
    expect(
      formatRouteSummary({ summary: { lengthInMeters: 850, travelTimeInSeconds: 300 } }),
    ).toBe('850 m · 5 min drive')
  })

  it('returns null without a route or with non-finite fields', () => {
    expect(formatRouteSummary(null)).toBeNull()
    expect(
      formatRouteSummary({ summary: { lengthInMeters: Number.NaN, travelTimeInSeconds: 60 } }),
    ).toBeNull()
  })
})

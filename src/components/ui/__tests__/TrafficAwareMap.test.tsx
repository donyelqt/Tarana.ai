import React from 'react'
import { render, screen } from '@testing-library/react'
import { TrafficAwareMap } from '../TrafficAwareMap'

function routeWithSeconds(seconds: number) {
  return {
    id: 'route-1',
    summary: { lengthInMeters: 5000, travelTimeInSeconds: seconds },
  } as never
}

describe('TrafficAwareMap route durations', () => {
  it('formats an hour-plus duration with hours and minutes', () => {
    render(
      <TrafficAwareMap
        currentRoute={routeWithSeconds(3900)}
        trafficAnalysis={{ congestionScore: 50 } as never}
      />,
    )
    expect(screen.getByText('1h 5m')).toBeInTheDocument()
  })

  it('shows an em dash instead of NaN for a non-finite alternative duration', () => {
    render(
      <TrafficAwareMap
        alternativeRoutes={[routeWithSeconds(Number.NaN)]}
      />,
    )
    expect(screen.getByText('—')).toBeInTheDocument()
    expect(screen.queryByText(/NaNmin/)).not.toBeInTheDocument()
  })
})

import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { LocationPoint } from '@/types/route-optimization'

const planItinerary: { current: unknown } = { current: null }
const calculateMock = jest.fn()
const clearMock = jest.fn()

jest.mock('../../hooks/useRouteCalculation', () => ({
  useRouteCalculation: () => ({
    state: {
      currentRoute: null,
      alternativeRoutes: [],
      trafficConditions: null,
      routeComparison: null,
      isCalculating: false,
      error: null,
      lastUpdated: null,
    },
    calculate: (...args: unknown[]) => {
      calculateMock(...args)
    },
    selectAlternative: jest.fn(),
    refreshTraffic: jest.fn(),
    clear: () => {
      clearMock()
    },
  }),
}))

jest.mock('../PlanIslandConfig', () => ({
  __esModule: true,
  default: () => null,
}))

jest.mock('../PlanModeSurface', () => ({
  __esModule: true,
  default: ({
    onDayStops,
    onPlanCleared,
    itinerary,
  }: {
    onDayStops: (points: LocationPoint[]) => void
    onPlanCleared?: () => void
    itinerary: unknown
  }) => (
    <div data-testid="plan-surface">
      {planItinerary.current ? (
        <>
          <button
            type="button"
            aria-label="Publish stops"
            onClick={() =>
              onDayStops([
                { id: 'a', name: 'Alpha Falls', address: 'Alpha Falls', lat: 16.41, lng: 120.59, desc: '', tags: [] },
                { id: 'b', name: 'Beta Falls', address: 'Beta Falls', lat: 16.42, lng: 120.6, desc: '', tags: [] },
              ])
            }
          />
          <button
            type="button"
            aria-label="Close plan"
            onClick={() => {
              planItinerary.current = null
              onDayStops([])
              if (onPlanCleared) onPlanCleared()
            }}
          />
        </>
      ) : null}
    </div>
  ),
}))

jest.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(''),
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  usePathname: () => '/',
}))

beforeAll(() => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
})

import ExploreMapView from '../ExploreMapView'

describe('plan close route teardown', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    planItinerary.current = { title: 'Baguio City Itinerary', subtitle: '' }
  })

  it('clears the drawn route when the plan is closed', async () => {
    const user = userEvent.setup()
    render(<ExploreMapView />)

    await user.click(screen.getByRole('button', { name: /plan mode/i }))
    await waitFor(() => expect(screen.getByRole('button', { name: /publish stops/i })).toBeInTheDocument())

    clearMock.mockClear()

    await user.click(screen.getByRole('button', { name: /publish stops/i }))
    await waitFor(() => expect(calculateMock).toHaveBeenCalledTimes(1))

    expect(clearMock).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: /close plan/i }))

    expect(clearMock).toHaveBeenCalledTimes(1)
  })
})
import React from 'react'
import { act, render, screen } from '@testing-library/react'
import RouteAnalysisLoader from '../RouteAnalysisLoader'

describe('RouteAnalysisLoader status copy', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('never announces fabricated route statistics', () => {
    render(<RouteAnalysisLoader />)
    const status = screen.getByRole('status')
    const seen: string[] = [status.getAttribute('aria-label') ?? '']

    for (let step = 0; step < 6; step++) {
      act(() => {
        jest.advanceTimersByTime(1100)
      })
      seen.push(status.getAttribute('aria-label') ?? '')
    }

    for (const label of seen) {
      expect(label).not.toMatch(/14 MIN|12\.3 KM|Saves 4 min|INCIDENTS|ROUTES EVALUATED/i)
    }
    expect(seen.some((label) => /finding routes|checking traffic|comparing/i.test(label))).toBe(true)
  })
})

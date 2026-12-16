import React from 'react'
import { act, render, screen } from '@testing-library/react'
import ItineraryPreview from '../ItineraryPreview'

import type { ComponentProps } from 'react'

const baseProps: ComponentProps<typeof ItineraryPreview> = {
  showPreview: true,
  isLoadingItinerary: true,
  generatedItinerary: null,
  weatherData: null,
  onSave: () => {},
  taranaaiLogo: '/logo.png',
  cityName: 'Baguio',
}

describe('ItineraryPreview loading messages', () => {
  beforeEach(() => {
    jest.useFakeTimers()
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('advances one message per interval tick while loading', () => {
    render(<ItineraryPreview {...baseProps} />)
    expect(screen.getByText('Finding the best spots for you...')).toBeInTheDocument()

    act(() => {
      jest.advanceTimersByTime(2500)
    })
    expect(screen.getByText('Checking real-time traffic conditions...')).toBeInTheDocument()

    act(() => {
      jest.advanceTimersByTime(2500)
    })
    expect(screen.getByText('Analyzing weather patterns...')).toBeInTheDocument()
  })

  it('stops advancing after loading ends', () => {
    const { rerender } = render(<ItineraryPreview {...baseProps} />)
    act(() => {
      jest.advanceTimersByTime(2500)
    })
    expect(screen.getByText('Checking real-time traffic conditions...')).toBeInTheDocument()

    rerender(<ItineraryPreview {...baseProps} isLoadingItinerary={false} />)
    act(() => {
      jest.advanceTimersByTime(5000)
    })

    rerender(<ItineraryPreview {...baseProps} />)
    expect(screen.getByText('Checking real-time traffic conditions...')).toBeInTheDocument()
  })
})

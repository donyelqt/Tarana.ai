import React from 'react'
import { act, render, screen, waitFor } from '@testing-library/react'
import { __resetStopCoordinateCache } from '../../lib/resolveStopCoordinates'

const saveMock = jest.fn(async (): Promise<void> => undefined)
let mockIsGenerating = false
const itinerary = {
  title: 'Test Trip',
  subtitle: 'Two stops',
  items: [
    {
      period: 'Day 1',
      activities: [
        { title: 'Alpha Falls', time: '9:00 AM' },
        { title: 'Beta Falls', time: '11:00 AM' },
      ],
    },
  ],
}

jest.mock('../../hooks/usePlanMode', () => ({
  usePlanMode: () => ({
    formSnapshot: { cityId: 'baguio' },
    generate: jest.fn(),
    clearPlan: jest.fn(),
    itinerary,
    save: saveMock,
    isGenerating: mockIsGenerating,
    isOutOfCredits: false,
    isCheckingCredits: false,
    creditBalance: null,
  }),
}))

jest.mock('../PlanIslandConfig', () => ({
  __esModule: true,
  default: () => null,
}))

jest.mock('../PlanSheet', () => ({
  __esModule: true,
  default: ({ isSaving, onSave }: { isSaving?: boolean; onSave: () => void }) => (
    <button type="button" data-testid="save" disabled={isSaving} onClick={onSave}>
      {isSaving ? 'Saving' : 'Save'}
    </button>
  ),
}))

import PlanModeSurface from '../PlanModeSurface'

type PendingFetch = { stop: string; resolve: (value: unknown) => void }
let pendingFetches: PendingFetch[] = []

function providerResponse(name: string, lat: number, lng: number) {
  return {
    ok: true,
    json: async () => ({ results: [{ name, coordinates: { lat, lng } }] }),
  }
}

beforeEach(() => {
  __resetStopCoordinateCache()
  pendingFetches = []
  saveMock.mockClear()
  mockIsGenerating = false
  global.fetch = jest.fn((url: string) => {
    const q = new URLSearchParams(url.split('?')[1] ?? '').get('q') ?? ''
    return new Promise((resolve) => {
      pendingFetches.push({ stop: q, resolve })
    })
  }) as never
})

async function resolveStop(name: string, lat: number, lng: number) {
  const pending = pendingFetches.find((p) => p.stop === name)
  if (!pending) throw new Error(`no pending lookup for ${name}`)
  pendingFetches = pendingFetches.filter((p) => p !== pending)
  await act(async () => {
    pending.resolve(providerResponse(name, lat, lng))
  })
}

describe('PlanModeSurface settled publishing', () => {
  it('publishes the day stops once, only after every stop resolves', async () => {
    const onDayStops = jest.fn()
    render(<PlanModeSurface islandSlot={null} onDayStops={onDayStops} />)

    await waitFor(() => expect(pendingFetches.length).toBeGreaterThan(0))
    await resolveStop('Alpha Falls', 16.41, 120.59)
    expect(onDayStops).not.toHaveBeenCalledWith(
      expect.arrayContaining([expect.objectContaining({ name: 'Alpha Falls' })]),
    )

    await resolveStop('Beta Falls', 16.42, 120.6)
    await waitFor(() => expect(onDayStops).toHaveBeenCalled())
    const lastCall = onDayStops.mock.calls[onDayStops.mock.calls.length - 1][0]
    expect(lastCall.map((p: { name: string }) => p.name)).toEqual(['Alpha Falls', 'Beta Falls'])
  })

  it('locks save while a save is in flight', async () => {
    let resolveSave!: () => void
    saveMock.mockReturnValueOnce(new Promise<void>((resolve) => { resolveSave = resolve }))
    const onDayStops = jest.fn()
    render(<PlanModeSurface islandSlot={null} onDayStops={onDayStops} />)

    await act(async () => {
      screen.getByTestId('save').click()
    })
    expect(screen.getByTestId('save')).toBeDisabled()

    await act(async () => {
      resolveSave()
    })
    expect(screen.getByTestId('save')).not.toBeDisabled()
  })

  it('locks save while a re-generation is in flight so the old itinerary cannot be saved under new form data', async () => {
    mockIsGenerating = true
    render(<PlanModeSurface islandSlot={null} onDayStops={jest.fn()} />)

    expect(screen.getByTestId('save')).toBeDisabled()
    await act(async () => {
      screen.getByTestId('save').click()
    })
    expect(saveMock).not.toHaveBeenCalled()
  })
})

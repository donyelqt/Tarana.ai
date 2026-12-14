import React from 'react'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import PlanSheet from '../PlanSheet'
import type { ItineraryData } from '@/app/itinerary-generator/types'

const itinerary: ItineraryData = {
  title: 'Your Baguio Adventure',
  subtitle: '3 days',
  items: [
    {
      period: 'Day 1 - Morning',
      activities: [
        { title: 'Burnham Park', desc: 'Lakeside walk', time: '9:00 AM', image: '', tags: ['Park'] },
        { title: 'Mystery Tower', desc: 'Overlook', time: '11:00 AM', image: '', tags: ['Viewpoint'] },
      ],
    },
    {
      period: 'Day 1 - Evening',
      activities: [
        { title: 'Session Road', desc: 'Dinner', time: '7:00 PM', image: '', tags: ['Food'] },
      ],
    },
    {
      period: 'Day 2 - Morning',
      activities: [
        { title: 'Nonexistent Place', desc: 'Unresolved', time: '9:00 AM', image: '', tags: [] },
      ],
    },
  ],
}

const resolvedFor = (title: string) =>
  title === 'Burnham Park'
    ? { lat: 16.4093, lon: 120.595 }
    : title === 'Mystery Tower'
      ? { lat: 16.4025, lon: 120.5698 }
      : null

type SheetOverrides = Omit<Partial<React.ComponentProps<typeof PlanSheet>>, 'activeDay' | 'onDayChange'>

function setup(overrides: SheetOverrides = {}) {
  function Host(props: Omit<React.ComponentProps<typeof PlanSheet>, 'activeDay' | 'onDayChange'>) {
    const [day, setDay] = React.useState(0)
    return <PlanSheet {...props} activeDay={day} onDayChange={setDay} />
  }

  const props = {
    itinerary,
    resolveCoordinates: resolvedFor,
    onSave: jest.fn(),
    onClose: jest.fn(),
    isSaving: false,
    onMinimize: jest.fn(),
    minimized: false,
    ...overrides,
  }
  render(
    <Host
      itinerary={props.itinerary}
      resolveCoordinates={props.resolveCoordinates}
      onSave={props.onSave}
      onClose={props.onClose}
      isSaving={props.isSaving}
      onMinimize={props.onMinimize}
      minimized={props.minimized}
    />
  )
  return props
}

describe('PlanSheet', () => {
  beforeEach(() => jest.clearAllMocks())

  it('renders nothing without an itinerary', () => {
    const { container } = render(
      <PlanSheet
        itinerary={null}
        resolveCoordinates={resolvedFor}
        onSave={jest.fn()}
        activeDay={0}
        onDayChange={jest.fn()}
        onClose={jest.fn()}
        isSaving={false}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('groups stops by day', () => {
    setup()
    expect(screen.getByRole('button', { name: /day 1/i })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /day 2/i })).toBeInTheDocument()
  })

  it('lists every stop of the selected day', async () => {
    const user = userEvent.setup()
    setup()

    expect(screen.getByText('Burnham Park')).toBeInTheDocument()
    expect(screen.getByText('Mystery Tower')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /day 2/i }))
    expect(screen.getByText('Nonexistent Place')).toBeInTheDocument()
  })

  it('marks a stop whose location could not be resolved instead of dropping it', async () => {
    const user = userEvent.setup()
    setup()

    await user.click(screen.getByRole('button', { name: /day 2/i }))

    expect(screen.getByText('Nonexistent Place')).toBeInTheDocument()
    expect(screen.getByText(/no location/i)).toBeInTheDocument()
  })

  it('marks only the stops it could not resolve', async () => {
    setup()

    await act(async () => {})

    expect(screen.getAllByText(/no location/i)).toHaveLength(1)
    const burnhamRow = screen.getByText('Burnham Park').closest('li') as HTMLElement
    const mysteryRow = screen.getByText('Mystery Tower').closest('li') as HTMLElement
    const sessionRow = screen.getByText('Session Road').closest('li') as HTMLElement
    expect(burnhamRow).not.toHaveTextContent(/no location/i)
    expect(mysteryRow).not.toHaveTextContent(/no location/i)
    expect(sessionRow).toHaveTextContent(/no location/i)
  })

  it('expands a stop to show its description on click, and collapses on second click', async () => {
    const user = userEvent.setup()
    setup()

    expect(screen.queryByText('Lakeside walk')).not.toBeInTheDocument()
    const row = screen.getByRole('button', { name: /burnham park/i })
    expect(row).toHaveAttribute('aria-expanded', 'false')

    await user.click(row)
    expect(screen.getByText('Lakeside walk')).toBeInTheDocument()
    expect(row).toHaveAttribute('aria-expanded', 'true')

    await user.click(row)
    expect(screen.queryByText('Lakeside walk')).not.toBeInTheDocument()
  })

  it('shows the stop photo and tags in the expanded detail', async () => {
    const user = userEvent.setup()
    setup({
      itinerary: {
        ...itinerary,
        items: itinerary.items.map((item, itemIndex) =>
          itemIndex === 0
            ? { ...item, activities: item.activities.map((a, actIndex) => actIndex === 0 ? { ...a, image: '/images/burnham-park.jpg' } : a) }
            : item,
        ),
      },
    })

    await user.click(screen.getByRole('button', { name: /burnham park/i }))

    const photo = screen.getByAltText('Burnham Park')
    expect(photo.getAttribute('src')).toContain('burnham-park')
    expect(screen.getByText('Park')).toBeInTheDocument()
  })

  it('resolves every stop of the selected day through the callback', () => {
    const resolveCoordinates = jest.fn(resolvedFor)
    setup({ resolveCoordinates })

    expect(resolveCoordinates).toHaveBeenCalledTimes(3)
  })

  it('saves the plan', async () => {
    const user = userEvent.setup()
    const props = setup()

    await user.click(screen.getByRole('button', { name: /save/i }))

    expect(props.onSave).toHaveBeenCalledTimes(1)
  })

  it('disables save while a save is in flight', async () => {
    const user = userEvent.setup()
    const props = setup({ isSaving: true })

    await user.click(screen.getByRole('button', { name: /sav(e|ing)/i }))

    expect(props.onSave).not.toHaveBeenCalled()
  })
})

describe('PlanSheet minimize', () => {
  it('offers a minimize control beside close', () => {
    const props = setup()

    expect(screen.getByRole('button', { name: /minimize plan/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /close plan/i })).toBeInTheDocument()
    expect(props.onMinimize).toBeDefined()
  })

  it('collapses without discarding the plan', async () => {
    const user = userEvent.setup()
    const props = setup({ minimized: false })

    await user.click(screen.getByRole('button', { name: /minimize plan/i }))

    expect(props.onMinimize).toHaveBeenCalledTimes(1)
    expect(props.onClose).not.toHaveBeenCalled()
  })

  it('shows a restore bar when minimized, hiding the stop list', () => {
    setup({ minimized: true })

    expect(screen.getByRole('button', { name: /restore plan/i })).toBeInTheDocument()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /save itinerary/i })).not.toBeInTheDocument()
  })

  it('restores from the bar without discarding', async () => {
    const user = userEvent.setup()
    const props = setup({ minimized: true })

    await user.click(screen.getByRole('button', { name: /restore plan/i }))

    expect(props.onMinimize).toHaveBeenCalledTimes(1)
    expect(props.onClose).not.toHaveBeenCalled()
  })

  it('announces stops that could not be placed on the map route', async () => {
    const user = userEvent.setup()
    setup()
    await user.click(screen.getByRole('button', { name: /day 2/i }))
    expect(screen.getByText(/could not be placed on the map/i)).toBeInTheDocument()
  })

  it('marks the clamped last day pressed when activeDay is out of range', () => {
    render(
      <PlanSheet
        itinerary={itinerary}
        resolveCoordinates={resolvedFor}
        onSave={jest.fn()}
        activeDay={99}
        onDayChange={jest.fn()}
        onClose={jest.fn()}
        isSaving={false}
      />,
    )
    expect(screen.getByRole('button', { name: /day 2/i })).toHaveAttribute('aria-pressed', 'true')
  })

  it('renders a route summary when one is provided', () => {
    render(
      <PlanSheet
        itinerary={itinerary}
        resolveCoordinates={resolvedFor}
        onSave={jest.fn()}
        activeDay={0}
        onDayChange={jest.fn()}
        onClose={jest.fn()}
        isSaving={false}
        routeSummary="12.3 km · 25 min"
      />,
    )
    expect(screen.getByText('12.3 km · 25 min')).toBeInTheDocument()
  })
})
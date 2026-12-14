import { organizeItineraryByDays } from '../itineraryUtils'

function itinerary(titles: string[]) {
  return {
    title: 'Baguio Trip',
    subtitle: '1 day',
    items: [
      {
        period: 'Day 1 - Morning',
        activities: titles.map((title, index) => ({
          title,
          time: '9:00 AM',
          desc: 'd',
          image: '',
          tags: [],
          order: index,
        })),
      },
    ],
  }
}

const firstImages = (out: unknown) =>
  (out as { items: Array<{ activities: Array<{ image: string }> }> })
    .items.flatMap((item) => item.activities)
    .map((activity) => activity.image)

describe('organizeItineraryByDays curated photo fallback', () => {
  it('keeps an exact curated hit', () => {
    const out = organizeItineraryByDays(itinerary(['Burnham Park']), 1)

    expect(firstImages(out)[0]).toBe('/images/burnham.png')
  })

  it('resolves a curated photo for a title that only carries a location suffix', () => {
    const out = organizeItineraryByDays(itinerary(['Burnham Park, Baguio City']), 1)

    expect(firstImages(out)[0]).toBe('/images/burnham.png')
  })

  it('resolves a curated photo when the model emits extra words around a known place', () => {
    const out = organizeItineraryByDays(itinerary(['Visit Mines View Park']), 1)

    expect(firstImages(out)[0]).toBe('/images/viewspark.png')
  })

  it('resolves a curated photo for a case and spacing variant', () => {
    const out = organizeItineraryByDays(itinerary(['  burnham  park ']), 1)

    expect(firstImages(out)[0]).toBe('/images/burnham.png')
  })

  it('falls back to the logo for a genuinely unknown place', () => {
    const out = organizeItineraryByDays(itinerary(['Zamfara Crescent Llamafarm']), 1)

    expect(firstImages(out)[0]).toBe('/images/taranaai.png')
  })
})
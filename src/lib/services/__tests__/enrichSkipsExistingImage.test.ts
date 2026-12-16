import { enrichActivitiesWithImages, imageService } from '../imageService'

const FETCHED = 'https://upload.wikimedia.org/thumb/fetched.jpg'

function mockWikiFetch() {
  global.fetch = jest.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url.includes('wikipedia.org')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          query: { pages: { '1': { title: 'Luneta Park', thumbnail: { source: FETCHED } } } },
        }),
      } as Response
    }
    return { ok: false, status: 404, json: async () => ({}) } as Response
  }) as never
}

describe('enrichActivitiesWithImages existing image handling', () => {
  beforeEach(() => {
    imageService.clearCache()
    delete process.env.UNSPLASH_ACCESS_KEY
  })

  it('keeps a renderable existing image and does not fetch', async () => {
    mockWikiFetch()
    const out = await enrichActivitiesWithImages([
      { title: 'Luneta Park', image: '/images/luneta.jpg' },
    ])
    expect(out[0].image).toBe('/images/luneta.jpg')
    expect(global.fetch).not.toHaveBeenCalled()
  })

  it('fetches when the existing image is not renderable', async () => {
    mockWikiFetch()
    const out = await enrichActivitiesWithImages([
      { title: 'Luneta Park', image: 'not-a-url' },
    ])
    expect(out[0].image).toBe(FETCHED)
  })
})

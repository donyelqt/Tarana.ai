import { getAccurateImageForPlace, imageService } from '../imageService'

const THUMB = 'https://upload.wikimedia.org/thumb/example.jpg'

function wikiResponse(pageTitle: string) {
  global.fetch = jest.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url.includes('wikipedia.org')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          query: {
            pages: {
              '123': { title: pageTitle, thumbnail: { source: THUMB } },
            },
          },
        }),
      } as Response
    }
    return { ok: false, status: 404, json: async () => ({}) } as Response
  }) as never
}

describe('getAccurateImageForPlace wikimedia tier', () => {
  beforeEach(() => {
    imageService.clearCache()
    delete process.env.UNSPLASH_ACCESS_KEY
  })

  it('accepts the thumbnail when the page title matches the place title', async () => {
    wikiResponse('Burnham Park')
    await expect(
      getAccurateImageForPlace({ title: 'Burnham Park', city: 'Baguio' }),
    ).resolves.toBe(THUMB)
  })

  it('rejects a thumbnail whose page title is a different article', async () => {
    wikiResponse('Al Ray De Carlos (singer)')
    await expect(
      getAccurateImageForPlace({ title: 'Al Ray De Carlos' }),
    ).resolves.toBeNull()
  })

  it('accepts casing and underscore variants of the same title', async () => {
    wikiResponse('Burnham Park')
    await expect(
      getAccurateImageForPlace({ title: 'burnham_park' }),
    ).resolves.toBe(THUMB)
  })
})

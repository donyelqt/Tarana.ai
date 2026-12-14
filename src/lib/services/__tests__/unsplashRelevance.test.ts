import { enrichActivitiesWithImages } from '../imageService';

jest.mock('@/lib/observability/httpMetrics', () => ({
  timedHttp: (_route: string, _m: string, fn: () => Promise<unknown>) => fn(),
  observeHttp: jest.fn(),
  snapshotHttpMetrics: () => [],
  renderPrometheusExposition: () => '',
  toStatusClass: (s: number) => (s < 300 ? '2xx' : s < 500 ? '4xx' : s < 500 ? '4xx' : '5xx'),
  resetHttpMetrics: jest.fn(),
  DURATION_BUCKETS: [],
}));

function unsplashResponse(description: string | null, alt: string | null) {
  return {
    ok: true,
    status: 200,
    json: async () => ({
      results: [{ description, alt_description: alt, urls: { regular: 'https://images.unsplash.com/photo-x' } }],
    }),
  };
}

describe('unsplash tier rejects photos unrelated to the place', () => {
  let fetchMock: jest.Mock;

  beforeEach(() => {
    jest.resetModules();
    process.env.UNSPLASH_ACCESS_KEY = 'test-key';
    fetchMock = jest.fn(async (url: unknown) => {
      const s = String(url);
      if (s.includes('wikipedia.org')) {
        return { ok: true, status: 200, json: async () => ({ query: { pages: {} } }) };
      }
      if (s.includes('api.unsplash.com')) {
        return unsplashResponse('a man standing in front of a mural', 'a man standing in front of a mural');
      }
      return { ok: false, status: 404, json: async () => ({}) };
    });
    (global as unknown as { fetch: unknown }).fetch = fetchMock;
  });

  afterEach(() => {
    delete process.env.UNSPLASH_ACCESS_KEY;
  });

  it('drops the result when the place name appears nowhere in it', async () => {
    const { enrichActivitiesWithImages: enrich } = await import('../imageService');
    const enriched = await enrich(
      [{ title: 'Al Ray De Carlos', lat: 14.6, lon: 120.98, image: '' }],
      { city: 'Manila' }
    );
    expect(enriched[0].image).toBe('');
  });

  it('keeps the result when the place name appears in the description', async () => {
    fetchMock.mockImplementation(async (url: unknown) => {
      const s = String(url);
      if (s.includes('wikipedia.org')) {
        return { ok: true, status: 200, json: async () => ({ query: { pages: {} } }) };
      }
      if (s.includes('api.unsplash.com')) {
        return unsplashResponse('Rizal Park in Manila at golden hour', 'Rizal Park');
      }
      return { ok: false, status: 404, json: async () => ({}) };
    });
    const { enrichActivitiesWithImages: enrich } = await import('../imageService');
    const enriched = await enrich(
      [{ title: 'Rizal Park', lat: 14.6, lon: 120.98, image: '' }],
      { city: 'Manila' }
    );
    expect(enriched[0].image).toBe('https://images.unsplash.com/photo-x');
  });
});
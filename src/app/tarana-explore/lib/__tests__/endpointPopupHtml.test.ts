import { buildEndpointPopupHtml } from '../endpointPopupHtml'

describe('buildEndpointPopupHtml', () => {
  it('labels the origin and escapes its name and address', () => {
    const html = buildEndpointPopupHtml({
      kind: 'origin',
      name: 'UC <script>alert(1)</script>',
      address: 'Gov. Pack Rd',
    })
    expect(html).toContain('Starting Point')
    expect(html).toContain('&lt;script&gt;')
    expect(html).not.toContain('<script>alert(1)</script>')
    expect(html).toContain('Gov. Pack Rd')
    expect(html).toContain('#22c55e')
  })

  it('labels the destination with the red accent', () => {
    const html = buildEndpointPopupHtml({
      kind: 'destination',
      name: 'Burnham Park',
      address: 'Baguio City',
    })
    expect(html).toContain('Destination')
    expect(html).toContain('Burnham Park')
    expect(html).toContain('#ef4444')
  })

  it('falls back to generic labels when name and address are absent', () => {
    expect(buildEndpointPopupHtml({ kind: 'origin' })).toContain('Origin')
    expect(buildEndpointPopupHtml({ kind: 'origin' })).toContain('Starting location')
    expect(buildEndpointPopupHtml({ kind: 'destination' })).toContain('Destination')
    expect(buildEndpointPopupHtml({ kind: 'destination' })).toContain('End location')
  })
})

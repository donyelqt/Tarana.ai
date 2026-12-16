import { buildMarkerElementHtml } from '../markerElementHtml'

describe('buildMarkerElementHtml', () => {
  it('builds the green pulsing origin marker with its pin path', () => {
    const html = buildMarkerElementHtml('origin')
    expect(html).toContain('animation: pulse-origin 2s ease-in-out infinite')
    expect(html).toContain('linear-gradient(135deg, #22c55e 0%, #16a34a 100%)')
    expect(html).toContain('rgba(34, 197, 94, 0.2)')
    expect(html).toContain('M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5')
  })

  it('builds the red pulsing destination marker with its star path', () => {
    const html = buildMarkerElementHtml('destination')
    expect(html).toContain('animation: pulse-destination 2s ease-in-out infinite')
    expect(html).toContain('linear-gradient(135deg, #ef4444 0%, #dc2626 100%)')
    expect(html).toContain('rgba(239, 68, 68, 0.2)')
    expect(html).toContain('M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z')
  })

  it('builds the blue numbered waypoint marker for the given index', () => {
    const html = buildMarkerElementHtml('waypoint', 2)
    expect(html).toContain('linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)')
    expect(html).toContain('rgba(59, 130, 246, 0.15)')
    expect(html).toContain('border: 1px solid rgba(59, 130, 246, 0.22)')
    expect(html).toContain('>\n              3\n            </div>')
  })

  it('does not share endpoint accents between origin and destination', () => {
    expect(buildMarkerElementHtml('origin')).not.toContain('#ef4444')
    expect(buildMarkerElementHtml('destination')).not.toContain('#22c55e')
  })
})

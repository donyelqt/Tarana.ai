import { buildWaypointPopupHtml } from '../waypointPopupHtml'
import type { LocationPoint } from '@/types/route-optimization'

const waypoint: LocationPoint = {
  id: 'plan:1:Burnham Park',
  name: 'Burnham Park',
  address: 'Burnham Park',
  lat: 16.4093,
  lng: 120.595,
  category: 'Stop',
  imageSrc: '/images/burnham-park.jpg',
  desc: 'A scenic lakeside park in downtown Baguio.',
  tags: ['Park'],
}

describe('buildWaypointPopupHtml', () => {
  it('shows the stop photo the itinerary carries', () => {
    const html = buildWaypointPopupHtml(waypoint, 0)

    expect(html).toContain('<img src="/images/burnham-park.jpg"')
    expect(html).toContain('alt="Burnham Park"')
  })

  it('shows the stop description', () => {
    const html = buildWaypointPopupHtml(waypoint, 0)

    expect(html).toContain('A scenic lakeside park in downtown Baguio.')
  })

  it('renders no image or description when the itinerary carries none', () => {
    const bare: LocationPoint = {
      id: 'plan:0:A',
      name: 'A',
      address: 'A',
      lat: 16.4,
      lng: 120.5,
      category: 'Stop',
      imageSrc: null,
      desc: '',
    }
    const html = buildWaypointPopupHtml(bare, 0)

    expect(html).not.toContain('<img')
    expect(html).toContain('>A</div>')
  })

  it('renders markup in the photo source, name, and description inert', () => {
    const hostile: LocationPoint = {
      id: 'x',
      name: '<img src=x onerror=alert(1)>',
      address: 'addr',
      lat: 16.4,
      lng: 120.5,
      category: 'Stop',
      imageSrc: '"><img src=x onerror=alert(1)>',
      desc: '<script>alert(2)</script>',
    }
    const html = buildWaypointPopupHtml(hostile, 0)

    expect(html).not.toContain('<img src=x onerror')
    expect(html).not.toContain('<script>alert(2)</script>')
  })

  it('numbers the stop from its position in the route', () => {
    expect(buildWaypointPopupHtml(waypoint, 2)).toContain('>3</div>')
  })
})
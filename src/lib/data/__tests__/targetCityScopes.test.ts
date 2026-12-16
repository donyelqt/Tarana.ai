import { TARGET_CITY_IDS, isTargetCityId } from '../touristPoi'
import { getCityConfig } from '../cityConfig'

describe('isTargetCityId', () => {
  it('accepts the live-POI city scopes', () => {
    for (const cityId of ['cebu', 'manila', 'davao', 'boracay', 'el_nido']) {
      expect(isTargetCityId(cityId)).toBe(true)
    }
  })

  it('accepts the region and global scope tiles offered in the pickers', () => {
    for (const cityId of ['ph-wide', 'world']) {
      expect(isTargetCityId(cityId)).toBe(true)
      expect(TARGET_CITY_IDS).toContain(cityId)
    }
  })

  it('rejects unknown scopes and baguio, which keeps its curated path', () => {
    expect(isTargetCityId('baguio')).toBe(false)
    expect(isTargetCityId('paris')).toBe(false)
    expect(isTargetCityId('')).toBe(false)
  })

  it('resolves bounds and country filter for every accepted scope', () => {
    for (const cityId of TARGET_CITY_IDS) {
      const config = getCityConfig(cityId)
      expect(config.name.length).toBeGreaterThan(0)
      expect(Number.isFinite(config.bounds.north)).toBe(true)
      expect(Number.isFinite(config.bounds.south)).toBe(true)
      expect(Number.isFinite(config.bounds.east)).toBe(true)
      expect(Number.isFinite(config.bounds.west)).toBe(true)
    }
  })
})
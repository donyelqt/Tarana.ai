export type CityId = "baguio" | "cebu" | "manila" | "davao" | "boracay" | "el_nido" | "ph-wide" | "world"

export interface CityBounds {
  north: number
  south: number
  east: number
  west: number
}

export interface CityConfig {
  id: CityId
  name: string
  center: { lat: number; lon: number }
  bounds: CityBounds
  timezone: string
  countrySet: string
  language: string
  defaultRadiusMeters: number
}

export const CITY_CONFIGS: Record<CityId, CityConfig> = {
  baguio: {
    id: "baguio",
    name: "Baguio City",
    center: { lat: 16.4134, lon: 120.5934 },
    bounds: { north: 16.47, south: 16.35, east: 120.65, west: 120.55 },
    timezone: "Asia/Manila",
    countrySet: "PH",
    language: "en-US",
    defaultRadiusMeters: 50000,
  },
  cebu: {
    id: "cebu",
    name: "Cebu City",
    center: { lat: 10.3157, lon: 123.8854 },
    bounds: { north: 10.45, south: 10.18, east: 124.05, west: 123.75 },
    timezone: "Asia/Manila",
    countrySet: "PH",
    language: "en-US",
    defaultRadiusMeters: 50000,
  },
  manila: {
    id: "manila",
    name: "Manila",
    center: { lat: 14.5995, lon: 120.9842 },
    bounds: { north: 14.8, south: 14.4, east: 121.15, west: 120.85 },
    timezone: "Asia/Manila",
    countrySet: "PH",
    language: "en-US",
    defaultRadiusMeters: 50000,
  },
  davao: {
    id: "davao",
    name: "Davao City",
    center: { lat: 7.1907, lon: 125.4553 },
    bounds: { north: 7.35, south: 7.05, east: 125.6, west: 125.3 },
    timezone: "Asia/Manila",
    countrySet: "PH",
    language: "en-US",
    defaultRadiusMeters: 50000,
  },
  boracay: {
    id: "boracay",
    name: "Boracay",
    center: { lat: 11.9674, lon: 121.9248 },
    bounds: { north: 11.995, south: 11.935, east: 121.955, west: 121.895 },
    timezone: "Asia/Manila",
    countrySet: "PH",
    language: "en-US",
    defaultRadiusMeters: 50000,
  },
  el_nido: {
    id: "el_nido",
    name: "El Nido",
    center: { lat: 11.194, lon: 119.393 },
    bounds: { north: 11.32, south: 11.05, east: 119.55, west: 119.15 },
    timezone: "Asia/Manila",
    countrySet: "PH",
    language: "en-US",
    defaultRadiusMeters: 50000,
  },
  "ph-wide": {
    id: "ph-wide",
    name: "Philippines",
    center: { lat: 12.8797, lon: 121.774 },
    bounds: { north: 21.0, south: 4.5, east: 127.0, west: 116.0 },
    timezone: "Asia/Manila",
    countrySet: "PH",
    language: "en-US",
    defaultRadiusMeters: 100000,
  },
  world: {
    id: "world",
    name: "World",
    center: { lat: 48.8566, lon: 2.3522 },
    bounds: { north: 60.0, south: -40.0, east: 150.0, west: -130.0 },
    timezone: "UTC",
    countrySet: "",
    language: "en-US",
    defaultRadiusMeters: 100000,
  },
}

export function getCityConfig(cityId: string): CityConfig {
  const key = (cityId?.toLowerCase() ?? "baguio") as CityId
  return CITY_CONFIGS[key] ?? CITY_CONFIGS.baguio
}

export function getCityCenter(cityId: string) {
  return getCityConfig(cityId).center
}

export function getCityBounds(cityId: string): CityBounds {
  return getCityConfig(cityId).bounds
}

export function isWithinCityBounds(lat: number, lon: number, cityId: string = "baguio"): boolean {
  const b = getCityBounds(cityId)
  return lat >= b.south && lat <= b.north && lon >= b.west && lon <= b.east
}

export function getCityTime(cityId: string = "baguio"): Date {
  const tz = getCityConfig(cityId).timezone
  return new Date(new Date().toLocaleString("en-US", { timeZone: tz }))
}

export function getCityTimezone(cityId: string = "baguio"): string {
  return getCityConfig(cityId).timezone
}

export function getCityLanguage(cityId: string = "baguio"): string {
  return getCityConfig(cityId).language
}

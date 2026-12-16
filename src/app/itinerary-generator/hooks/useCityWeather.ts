import { useEffect, useState } from 'react'
import type { WeatherData } from '@/lib/core'
import { getCityCenter } from '@/lib/data/cityConfig'
import { fetchWeatherData } from '../utils/weatherUtils'

export function useCityWeather(cityId: string): WeatherData | null {
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null)

  useEffect(() => {
    let cancelled = false
    const { lat, lon } = getCityCenter(cityId)
    fetchWeatherData(lat, lon).then((data) => {
      if (!cancelled) setWeatherData(data)
    })
    return () => {
      cancelled = true
    }
  }, [cityId])

  return weatherData
}

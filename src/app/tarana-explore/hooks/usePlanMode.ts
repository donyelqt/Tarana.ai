'use client'

import { useCallback, useRef, useState } from 'react'
import type { FormData } from '@/app/itinerary-generator/types'
import type { WeatherData } from '@/lib/core'
import { useItineraryGenerator } from '@/app/itinerary-generator/hooks/useItineraryGenerator'
import { fetchWeatherData } from '@/app/itinerary-generator/utils/weatherUtils'
import { getCityCenter } from '@/lib/data/cityConfig'
export function usePlanMode() {
  const [formSnapshot, setFormSnapshot] = useState<FormData | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const generationRef = useRef(0)
  const generationActiveRef = useRef(false)
  const {
    generatedItinerary,
    handleGenerateItinerary,
    handleSaveItinerary,
    setGeneratedItinerary,
    setFormSnapshot: setGalaSnapshot,
    isOutOfCredits,
    isCheckingCredits,
    creditBalance,
  } = useItineraryGenerator()

  const fetchWeatherFor = useCallback(
    async (cityId: FormData['cityId']): Promise<WeatherData | null> => {
      const { lat, lon } = getCityCenter(cityId ?? 'baguio')
      try {
        return await fetchWeatherData(lat, lon)
      } catch {
        return null
      }
    },
    []
  )

  const generate = useCallback(
    async (formData: FormData) => {
      if (generationActiveRef.current) return
      generationActiveRef.current = true
      const generation = ++generationRef.current
      setFormSnapshot(formData)
      setGalaSnapshot(formData)
      setIsGenerating(true)
      try {
        const weatherData = await fetchWeatherFor(formData.cityId)
        if (generationRef.current !== generation) return
        await handleGenerateItinerary(formData, weatherData ?? null, {
          onStart: () => { if (generationRef.current === generation) setIsGenerating(true) },
          onComplete: () => { if (generationRef.current === generation) setIsGenerating(false) },
          isCancelled: () => generationRef.current !== generation,
        })
      } finally {
        if (generationRef.current === generation) {
          generationActiveRef.current = false
          setIsGenerating(false)
        }
      }
    },
    [handleGenerateItinerary, setGalaSnapshot, fetchWeatherFor]
  )

  const clearPlan = useCallback(() => {
    generationRef.current += 1
    generationActiveRef.current = false
    setIsGenerating(false)
    setFormSnapshot(null)
    setGalaSnapshot(null)
    setGeneratedItinerary(null)
  }, [setGeneratedItinerary, setGalaSnapshot])

  return {
    formSnapshot,
    generate,
    clearPlan,
    itinerary: generatedItinerary,
    save: handleSaveItinerary,
    isGenerating,
    isOutOfCredits,
    isCheckingCredits,
    creditBalance,
  }
}

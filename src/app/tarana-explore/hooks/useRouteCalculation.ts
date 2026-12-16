"use client"

import { useState, useCallback, useRef } from 'react'
import {
  RouteRequest,
  RouteData,
  LocationPoint,
  RoutePreferences,
  RouteTrafficAnalysis,
  RouteComparison,
} from '@/types/route-optimization'

export interface RouteCalculationState {
  currentRoute: RouteData | null
  alternativeRoutes: RouteData[]
  trafficConditions: RouteTrafficAnalysis | null
  routeComparison: RouteComparison | null
  isCalculating: boolean
  error: string | null
  lastUpdated: Date | null
}

const initialState: RouteCalculationState = {
  currentRoute: null,
  alternativeRoutes: [],
  trafficConditions: null,
  routeComparison: null,
  isCalculating: false,
  error: null,
  lastUpdated: null,
}

export function useRouteCalculation() {
  const [state, setState] = useState<RouteCalculationState>(initialState)
  const sequenceRef = useRef(0)
  const stateRef = useRef(state)
  stateRef.current = state

  const calculate = useCallback(async (request: RouteRequest) => {
    const sequence = ++sequenceRef.current

    setState({
      ...initialState,
      isCalculating: true,
    })

    try {
      const response = await fetch('/api/routes/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      })

      if (!response.ok) {
        let message = response.statusText
        try {
          const body = await response.json()
          if (typeof body?.error === 'string' && body.error.length > 0) message = body.error
        } catch {
          // keep the status text when the body is not JSON
        }
        throw new Error(message)
      }

      const data = await response.json()

      if (sequence !== sequenceRef.current) return

      const comparison: RouteComparison | null =
        data.alternativeRoutes?.length > 0
          ? {
              routes: [data.primaryRoute, ...data.alternativeRoutes],
              trafficAnalyses: [
                data.trafficAnalysis,
                ...(data.alternativeAnalyses || []),
              ],
              recommendation: data.recommendations?.[0] || {
                type: 'primary',
                reason: 'Best available route',
                message: 'Recommended based on current traffic conditions',
                priority: 'medium',
              },
              bestRouteId: data.primaryRoute.id,
              comparisonMetrics: data.comparisonMetrics || {
                timeDifference: 0,
                distanceDifference: 0,
                trafficScore: data.trafficAnalysis?.congestionScore ?? 50,
              },
            }
          : null

      setState({
        currentRoute: data.primaryRoute,
        alternativeRoutes: data.alternativeRoutes ? [...data.alternativeRoutes] : [],
        trafficConditions: data.trafficAnalysis ?? null,
        routeComparison: comparison,
        isCalculating: false,
        error: null,
        lastUpdated: new Date(),
      })
    } catch (err) {
      if (sequence !== sequenceRef.current) return
      const message = err instanceof Error ? err.message : 'Route calculation failed'
      setState({
        ...initialState,
        error: message,
      })
    }
  }, [])

  const selectAlternative = useCallback((routeId: string) => {
    setState((prev) => {
      if (!prev.currentRoute || prev.currentRoute.id === routeId) return prev

      const all = [prev.currentRoute, ...prev.alternativeRoutes]
      const target = all.find((r) => r.id === routeId)
      if (!target) return prev

      const newAlternatives = all.filter((r) => r.id !== routeId)

      return {
        ...prev,
        currentRoute: target,
        alternativeRoutes: newAlternatives,
        routeComparison: prev.routeComparison
          ? { ...prev.routeComparison, bestRouteId: routeId }
          : prev.routeComparison,
      }
    })
  }, [])

  const clear = useCallback(() => { sequenceRef.current += 1; setState(initialState) }, [])

  const refreshTraffic = useCallback(async () => {
    const route = stateRef.current.currentRoute
    if (!route) return

    const routeSnapshot = {
      id: route.id,
      summary: { travelTimeInSeconds: route.summary.travelTimeInSeconds },
      geometry: { coordinates: route.geometry.coordinates },
    }

    try {
      const r = await fetch(`/api/routes/traffic-analysis/${route.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ route: routeSnapshot }),
      })
      if (!r.ok) return
      const trafficData = await r.json()
      if (!trafficData) return
      if (stateRef.current.currentRoute?.id !== route.id) return
      setState((p) => ({
        ...p,
        trafficConditions: trafficData,
        lastUpdated: new Date(),
      }))
    } catch {
    }
  }, [])

  return {
    state,
    calculate,
    selectAlternative,
    refreshTraffic,
    clear,
  }
}

export type { RoutePreferences, LocationPoint, RouteRequest }

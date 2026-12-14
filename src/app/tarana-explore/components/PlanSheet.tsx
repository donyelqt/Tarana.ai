'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Image from 'next/image'
import { MapPinOff, X, Minus, MapPin, ChevronDown, Info } from 'lucide-react'
import type { StopCoordinates } from '../lib/resolveStopCoordinates'
import type { ItineraryData } from '@/app/itinerary-generator/types'

export interface ResolvedStop {
  title: string
  time: string
  desc: string
  tags: string[]
  imageSrc: string | null
  coordinates: { lat: number; lon: number } | null
}

export interface PlanSheetProps {
  itinerary: ItineraryData | null
  resolveCoordinates: (title: string) => StopCoordinates | null | Promise<StopCoordinates | null>
  onSave: () => void
  onClose: () => void
  isSaving?: boolean
  onMinimize?: () => void
  minimized?: boolean
  activeDay: number
  onDayChange: (dayIndex: number) => void
  routeSummary?: string | null
}

function dayLabel(period: string): string {
  const match = period.match(/day\s*(\d+)/i)
  return match ? `Day ${match[1]}` : period
}

function toSafeStopImageSrc(image: unknown): string | null {
  let raw: string | null = null
  if (typeof image === 'string') raw = image.trim()
  else if (image && typeof image === 'object' && 'src' in image && typeof (image as { src: unknown }).src === 'string') {
    raw = (image as { src: string }).src.trim()
  }
  if (!raw) return null
  if (raw.startsWith('images/')) raw = `/${raw}`
  return raw.startsWith('/') || raw.startsWith('https://') ? raw : null
}

const PlanSheet: React.FC<PlanSheetProps> = ({
  itinerary,
  resolveCoordinates,
  onSave,
  onClose,
  onMinimize,
  minimized = false,
  isSaving = false,
  activeDay,
  onDayChange,
  routeSummary,
}) => {
  const days = useMemo(() => {
    if (!itinerary?.items?.length) return []
    const byDay = new Map<string, { period: string; activities: ItineraryData['items'][number]['activities'] }[]>()
    for (const item of itinerary.items) {
      const key = dayLabel(item.period ?? '')
      const bucket = byDay.get(key)
      if (bucket) bucket.push(item)
      else byDay.set(key, [item])
    }
    return [...byDay.entries()]
  }, [itinerary])

  const currentIndex = days.length === 0 ? 0 : Math.min(activeDay, days.length - 1)
  const current = days[currentIndex]

  const stopTitles = useMemo(
    () =>
      current
        ? current[1].flatMap((item) => (item.activities ?? []).map((a) => ({
            title: a.title,
            time: a.time ?? '',
            desc: a.desc ?? '',
            tags: a.tags ?? [],
            imageSrc: toSafeStopImageSrc(a.image),
          })))
        : [],
    [current]
  )

  const [resolved, setResolved] = useState<Record<string, StopCoordinates | null>>({})
  const [expandedStop, setExpandedStop] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    for (const stop of stopTitles) {
      if (stop.title in resolved) continue
      Promise.resolve(resolveCoordinates(stop.title)).then((point) => {
        if (cancelled) return
        setResolved((prev) => (prev[stop.title] === point ? prev : { ...prev, [stop.title]: point }))
      })
    }
    return () => {
      cancelled = true
    }
  }, [stopTitles, resolveCoordinates])

  if (!itinerary || days.length === 0) return null

  const stops: ResolvedStop[] = stopTitles.map((stop) => ({
    ...stop,
    coordinates: stop.title in resolved ? resolved[stop.title] : null,
  }))

  if (minimized) {
    return (
      <div className="absolute bottom-0 left-0 right-0 z-30 px-4 pb-4">
        <button
          type="button"
          onClick={onMinimize}
          aria-label={`Restore plan: ${itinerary.title}`}
          className="mx-auto flex w-full max-w-2xl items-center gap-2 rounded-2xl border border-gray-200 bg-white/95 px-4 py-2.5 text-left shadow-lg backdrop-blur"
        >
          <MapPin className="h-4 w-4 flex-shrink-0 text-blue-600" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-gray-900">
            {itinerary.title}
          </span>
          <span className="flex-shrink-0 text-xs font-medium text-blue-600">Show</span>
        </button>
      </div>
    )
  }
  return (
    <div className="absolute bottom-0 left-0 right-0 z-30 px-4 pb-4">
      <section
        aria-label="Your plan"
        className="mx-auto max-w-2xl rounded-2xl border border-gray-200 bg-white/95 shadow-xl backdrop-blur"
      >
        <header className="flex items-start justify-between gap-3 border-b border-gray-100 px-4 py-3">
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-gray-900">{itinerary.title}</h2>
            {itinerary.subtitle ? (
              <p className="truncate text-xs text-gray-500">{itinerary.subtitle}</p>
            ) : null}
          </div>
          <div className="flex flex-shrink-0 items-center gap-1">
            {onMinimize ? (
              <button
                type="button"
                onClick={onMinimize}
                aria-label="Minimize plan"
                title="Minimize plan"
                className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <Minus className="h-4 w-4" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close plan"
              title="Close plan"
              className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {days.length > 1 ? (
          <div role="group" aria-label="Plan days" className="flex gap-1.5 border-b border-gray-100 px-4 py-2">
            {days.map(([label], index) => (
              <button
                key={label}
                type="button"
                aria-pressed={index === currentIndex}
                onClick={() => onDayChange(index)}
                className={
                  index === currentIndex
                    ? 'rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-600/25'
                    : 'rounded-full border border-gray-200 px-3 py-1 text-xs font-medium text-gray-600 hover:border-blue-300 hover:text-blue-700'
                }
              >
                {label}
              </button>
            ))}
          </div>
        ) : null}


        {stops.length > 0 && (stops.some((s) => !s.coordinates) || stops.length > 12) ? (
          <div className="flex items-start gap-2 border-b border-gray-100 px-4 py-2.5 text-xs text-gray-500">
            <Info className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-gray-400" aria-hidden="true" />
            <span className="min-w-0">
            {(() => {
              const unplaced = stops.filter((s) => !s.coordinates).length
              return unplaced > 0
                ? `${unplaced} ${unplaced === 1 ? 'stop' : 'stops'} could not be placed on the map and ${unplaced === 1 ? 'is' : 'are'} excluded from the route.`
                : null
            })()}
            {stops.length > 12 ? ' Only the first 12 stops can be routed on the map.' : ''}
            </span>
          </div>
        ) : null}
        <ol className="max-h-56 overflow-y-auto px-4 py-2">
          {stops.length === 0 ? (
            <li className="py-3 text-xs text-gray-500">Nothing scheduled for this day.</li>
          ) : (
            stops.map((stop, index) => {
              const stopKey = `${stop.title}-${index}`
              const expanded = expandedStop === stopKey
              const hasDetail = Boolean(stop.desc || stop.tags.length > 0 || stop.imageSrc)
              return (
              <li key={stopKey} className="py-2">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-blue-50 text-[10px] font-semibold text-blue-700">
                    {index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => setExpandedStop(expanded ? null : stopKey)}
                    aria-expanded={expanded}
                    disabled={!hasDetail}
                    className="flex min-w-0 flex-1 items-start gap-2 text-left disabled:cursor-default"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-gray-900">{stop.title}</span>
                      {stop.time ? <span className="block text-xs text-gray-500">{stop.time}</span> : null}
                    </span>
                    {hasDetail ? (
                      <ChevronDown
                        aria-hidden="true"
                        className={`mt-0.5 h-4 w-4 flex-shrink-0 text-gray-400 transition-transform duration-200 motion-reduce:transition-none ${expanded ? 'rotate-180' : ''}`}
                      />
                    ) : null}
                  </button>
                  {stop.coordinates ? null : (
                    <span className="flex flex-shrink-0 items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-500">
                      <MapPinOff className="h-3 w-3" aria-hidden="true" />
                      No location
                    </span>
                  )}
                </div>

                {expanded ? (
                  <div className="ml-5 mt-2 flex flex-col gap-2 border-l border-gray-200 pl-3">
                    {stop.imageSrc ? (
                      <Image
                        src={stop.imageSrc}
                        alt={stop.title}
                        width={240}
                        height={140}
                        className="h-28 w-full rounded-lg object-cover ring-1 ring-gray-200"
                      />
                    ) : null}
                    {stop.desc ? <p className="text-xs leading-relaxed text-gray-600">{stop.desc}</p> : null}
                    {stop.tags.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {stop.tags.map((tag) => (
                          <span key={tag} className="rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium text-gray-600 ring-1 ring-inset ring-gray-300/70">
                            {tag}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </li>
              )
            })
          )}
        </ol>

        <footer className="border-t border-gray-100 px-4 py-3">
          {routeSummary ? <p className="mb-2 text-center text-xs font-medium text-gray-600">{routeSummary}</p> : null}
          <button
            type="button"
            onClick={onSave}
            disabled={isSaving}
            className="w-full rounded-xl bg-gradient-to-b from-blue-700 to-blue-500 py-2 text-sm font-medium text-white transition-colors hover:to-blue-700 disabled:bg-none disabled:bg-gray-200 disabled:text-gray-400"
          >
            {isSaving ? 'Saving…' : 'Save itinerary'}
          </button>
        </footer>
      </section>
    </div>
  )
}

export default PlanSheet
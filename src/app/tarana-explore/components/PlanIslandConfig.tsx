'use client'

import React, { useEffect, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/core'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  budgetOptions,
  paxOptions,
  durationOptions,
  interests as galaInterests,
} from '@/app/itinerary-generator/data/itineraryData'
import { CITY_PILLS } from '@/app/itinerary-generator/components/ItineraryForm'
import type { CityId, FormData } from '@/app/itinerary-generator/types'
import { DatePicker } from '@/components/ui/date-picker'
import { endDateForDuration, datesMatchDuration } from '@/app/itinerary-generator/utils/travelDates'
import { useToast } from '@/components/ui/use-toast'


export interface PlanIslandConfigProps {
  onSubmit: (formData: FormData) => void
  isGenerating: boolean
  disabled?: boolean
}


export const PLAN_DATE_FORMAT = 'MMM d, yyyy'

const FIELD_LABEL = 'mb-1.5 text-xs font-medium text-gray-500'
const FOCUS_RING = 'focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2'
const TOGGLE_TRANSITION =
  'transition-[color,background-color,border-color,box-shadow,transform] duration-150 ease-out motion-reduce:transition-none'
const TOGGLE_BASE = [
  'rounded-lg border bg-white border-gray-200 text-gray-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600 active:scale-[0.97] focus-visible:active:scale-100 motion-reduce:active:scale-100',
  TOGGLE_TRANSITION,
  FOCUS_RING,
].join(' ')
const TOGGLE_SELECTED =
  'rounded-lg bg-gradient-to-b from-blue-700 to-blue-600 border-blue-600 text-white shadow-sm shadow-blue-700/25'
const PlanIslandConfig: React.FC<PlanIslandConfigProps> = ({
  onSubmit,
  isGenerating,
  disabled = false,
}) => {
  const { toast } = useToast()
  const [budget, setBudget] = useState('')
  const [pax, setPax] = useState('')
  const [duration, setDuration] = useState('')
  const [startDate, setStartDate] = useState<Date | undefined>()
  const [endDate, setEndDate] = useState<Date | undefined>()
  const [selectedInterests, setSelectedInterests] = useState<string[]>([])
  const [pillKey, setPillKey] = useState(CITY_PILLS[0].key)
  const [openBudget, setOpenBudget] = useState(false)

  
  
  
  
  useEffect(() => {
    if (!startDate || !duration) return
    const derived = endDateForDuration(startDate, duration)
    if (derived) setEndDate(derived)
  }, [startDate, duration])

  const activePill = CITY_PILLS.find((p) => p.key === pillKey) ?? CITY_PILLS[0]
  const complete =
    budget !== '' && pax !== '' && duration !== '' && selectedInterests.length > 0
  const canSubmit = complete && !isGenerating && !disabled

  const toggleInterest = (label: string) => {
    setSelectedInterests((prev) =>
      prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label]
    )
  }

  const submit = () => {
    if (!canSubmit) return
    
    
    if (!datesMatchDuration(startDate, endDate, duration)) {
      toast({
        title: 'Invalid Travel Dates',
        description: `The selected travel dates do not match the chosen duration (${duration}). Please adjust your dates.`,
        variant: 'destructive',
      })
      return
    }
    const formData: FormData = {
      budget,
      pax,
      duration,
      
      
      
      dates: { start: startDate, end: endDate },
      selectedInterests,
      trafficAware: true,
      
      
      cityId: activePill.cityId as CityId,
    }
    onSubmit(formData)
  }

  return (
    <div className="pointer-events-auto">
      {}
      <div className="px-3 pt-2 pb-1">
        <div className={cn(FIELD_LABEL)}>
          Destination
        </div>
        <div
          role="group"
          aria-label="Destination"
          className="grid grid-cols-4 gap-1.5"
        >
          {CITY_PILLS.map((pill) => {
            const isSelected = pill.key === pillKey
            return (
              <button
                key={pill.key}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setPillKey(pill.key)}
                title={`${pill.label} — ${pill.sublabel}`}
                className={cn(
                  isSelected ? TOGGLE_SELECTED : TOGGLE_BASE,
                  'flex flex-col items-center justify-center py-1.5 px-1'
                )}
              >
                <pill.Icon className={cn('h-4 w-4', isSelected ? 'text-white' : 'text-gray-400')} aria-hidden="true" />
                <span className="text-[10px] font-semibold leading-tight mt-0.5">{pill.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      <div className="border-t border-gray-100" />

      {}
      <div className="px-3 py-2">
        <div className={cn(FIELD_LABEL)}>
          Budget Range
        </div>
        <Popover open={openBudget} onOpenChange={setOpenBudget}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-expanded={openBudget}
              aria-haspopup="dialog"
              aria-label="Budget range"
              className={cn(
                'w-full flex items-center justify-between text-sm px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-100',
                FOCUS_RING
              )}
            >
              <span className={budget ? 'text-gray-900' : 'text-gray-400'}>
                {budget || 'Select budget range'}
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 opacity-50" aria-hidden="true" />
            </button>
          </PopoverTrigger>
          {}
          <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-1" align="start">
            {budgetOptions.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setBudget(option)
                  setOpenBudget(false)
                }}
                aria-pressed={budget === option}
                className={cn(
                  'w-full text-left text-sm px-3 py-2 rounded-md hover:bg-blue-50',
                  FOCUS_RING,
                  budget === option && 'bg-blue-50 text-blue-700 font-medium'
                )}
              >
                {option}
              </button>
            ))}
          </PopoverContent>
        </Popover>
      </div>

      {}
      <div className="px-3 pb-2">
        <div className={cn(FIELD_LABEL)}>
          Number of Pax
        </div>
        <div role="group" aria-label="Number of pax" className="grid grid-cols-4 gap-1.5">
          {paxOptions.map((opt) => (
            <button
              key={opt}
              type="button"
              aria-pressed={pax === opt}
              onClick={() => setPax(opt)}
              className={cn(
                pax === opt ? TOGGLE_SELECTED : TOGGLE_BASE,
                'py-1.5 text-xs font-medium'
              )}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      {}
      <div className="px-3 pb-2">
        <div className={cn(FIELD_LABEL)}>
          Duration
        </div>
        <div role="group" aria-label="Duration" className="grid grid-cols-4 gap-1.5">
          {durationOptions.map((opt) => (
            <button
              key={opt}
              type="button"
              aria-pressed={duration === opt}
              onClick={() => setDuration(opt)}
              className={cn(
                duration === opt ? TOGGLE_SELECTED : TOGGLE_BASE,
                'py-1.5 text-xs font-medium'
              )}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>


      {}
      <div className="px-3 pb-2">
        <div className={cn(FIELD_LABEL)}>
          Travel Dates
        </div>
        <div className="flex gap-1.5">
          {}
          <DatePicker
            date={startDate}
            setDate={setStartDate}
            placeholder="Start date"
            className={
              cn(
                'w-[150px] min-w-0 rounded-lg border-gray-200 text-sm font-normal hover:bg-gray-100',
                FOCUS_RING
              )
            }
            dateFormat={PLAN_DATE_FORMAT}
          />
          <DatePicker
            date={endDate}
            setDate={setEndDate}
            placeholder="End date"
            className={
              cn(
                'w-[150px] min-w-0 rounded-lg border-gray-200 text-sm font-normal hover:bg-gray-100',
                FOCUS_RING
              )
            }
            dateFormat={PLAN_DATE_FORMAT}
          />
        </div>
      </div>
      <div className="border-t border-gray-100" />

      {}
      <div className="px-3 py-2">
        <div className={cn(FIELD_LABEL)}>
          Travel Interests
        </div>
        <div role="group" aria-label="Travel interests" className="grid grid-cols-2 gap-1.5">
          {galaInterests.map(({ label }) => (
            <button
              key={label}
              type="button"
              aria-pressed={selectedInterests.includes(label)}
              onClick={() => toggleInterest(label)}
              className={cn(
                selectedInterests.includes(label) ? TOGGLE_SELECTED : TOGGLE_BASE,
                'py-1.5 px-2 text-xs font-medium truncate min-h-8 active:scale-[0.97]'
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {}
      <div className="border-t border-gray-100 p-2.5">
        <button
          type="button"
          onClick={submit}
          disabled={!canSubmit}
          className="w-full flex items-center justify-center gap-2 bg-gradient-to-b from-blue-700 to-blue-500 hover:to-blue-700 disabled:bg-none disabled:bg-gray-200 disabled:text-gray-400 text-white font-medium text-sm py-2.5 rounded-xl active:scale-[0.97] focus-visible:active:scale-100 motion-reduce:active:scale-100 motion-reduce:transition-none disabled:active:scale-100 transition-[transform,background-color] duration-150 ease-out"
        >
          {isGenerating ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
              <span>Generating itinerary…</span>
            </>
          ) : (
            <span>Generate itinerary</span>
          )}
        </button>
      </div>
    </div>
  )
}

export default PlanIslandConfig

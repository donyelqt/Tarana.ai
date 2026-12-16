import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/use-toast';
import { useQueryClient } from '@tanstack/react-query';
import { FormData, ItineraryData } from '../types';
import { WeatherData } from '@/lib/core/utils';
import { getSavedItineraries, saveItinerary } from '@/lib/data/savedItineraries';
import { useCreditBalance } from '@/hooks/useCreditBalance';
import { generateItinerary, enhanceItinerary } from '../services/itineraryService';
import { sampleItinerary } from '../data/itineraryData';
import { burnham } from '../../../../public';

const EMPTY_ITINERARY: ItineraryData = {
  title: '',
  subtitle: '',
  items: [],
};

export const useItineraryGenerator = () => {
  const [generatedItinerary, setGeneratedItinerary] = useState<ItineraryData | null>(null);
  const [formSnapshot, setFormSnapshot] = useState<FormData | null>(null);
  const router = useRouter();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { hasCredits, balance, refetch: refetchCredits, isLoading: isCheckingCredits, isLoaded: isCreditBalanceLoaded } = useCreditBalance({
    refetchIntervalMs: 60_000,
  });

  const handleGenerateItinerary = useCallback(async (
    formData: FormData, 
    weatherData: WeatherData | null, 
    callbacks: { 
      onStart?: () => void, 
      onComplete?: () => void,
      onError?: (error: string) => void,
      isCancelled?: () => boolean
    } = {}
  ) => {
    const { onStart, onComplete, onError, isCancelled } = callbacks;

    if (!hasCredits()) {
      const nextRefresh = balance?.nextRefresh
        ? new Date(balance.nextRefresh).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
          })
        : 'midnight';

      toast({
        title: 'No credits available',
        description: `You’ve used all your daily Tarana Gala credits. Credits refresh at ${nextRefresh}. Visit your dashboard to review credits and copy your referral link for more.`,
        variant: 'destructive',
      });

      if (onError) {
        onError('No credits available');
      }

      return;
    }

    setFormSnapshot(formData);
    
    if (onStart) onStart();

    try {
      const { itinerary, error } = await generateItinerary(formData, weatherData);
      if (isCancelled?.()) return;

      if (error || !itinerary) {
        console.error("Error from generateItinerary:", error);
        if (onError) onError(error || "Unknown error generating itinerary");
        
        setGeneratedItinerary(
          formData.cityId === 'baguio' || !formData.cityId
            ? enhanceItinerary(sampleItinerary, weatherData, formData.cityId)
            : EMPTY_ITINERARY
        );
        
        toast({
          title: "Using Sample Data",
          description: error || "An error occurred. Using sample data instead.",
          variant: "destructive",
        });
        return;
      }

      const enhancedItinerary = enhanceItinerary(itinerary, weatherData, formData.cityId);
      setGeneratedItinerary(enhancedItinerary);
      refetchCredits();

    } catch (error: any) {
      console.error("Unhandled error in handleGenerateItinerary:", error);
      if (isCancelled?.()) return;
      if (onError) onError(error.message || "An unexpected error occurred");

      setGeneratedItinerary(
        formData.cityId === 'baguio' || !formData.cityId
          ? enhanceItinerary(sampleItinerary, weatherData, formData.cityId)
          : EMPTY_ITINERARY
      );
      
      toast({
        title: "Error",
        description: "An unexpected error occurred. Using sample data instead.",
        variant: "destructive",
      });
    } finally {
      if (onComplete) onComplete();
    }
  }, [balance?.nextRefresh, hasCredits, refetchCredits, toast]);

  const handleSaveItinerary = useCallback(async (weatherData: WeatherData | null) => {
    if (!formSnapshot || !generatedItinerary) {
      toast({
        title: "Error",
        description: "Cannot save itinerary. Form data or itinerary data is missing.",
        variant: "destructive",
      });
      return;
    }

    try {
      const itineraryToSave = {
        title: formSnapshot.duration ? `Your ${formSnapshot.duration} Itinerary` : "Your Itinerary",
        date: formSnapshot.dates.start && formSnapshot.dates.end 
          ? `${new Date(formSnapshot.dates.start).toLocaleDateString()} - ${new Date(formSnapshot.dates.end).toLocaleDateString()}`
          : "Date not specified",
        budget: formSnapshot.budget,
        image: generatedItinerary?.items[0]?.activities[0]?.image || burnham,
        tags: formSnapshot.selectedInterests.length > 0 
          ? formSnapshot.selectedInterests 
          : (generatedItinerary?.items.flatMap(i => i.activities.flatMap(a => a.tags || [])) || []),
        formData: {
          ...formSnapshot,
          dates: {
            start: formSnapshot.dates.start ? new Date(formSnapshot.dates.start).toISOString() : "",
            end: formSnapshot.dates.end ? new Date(formSnapshot.dates.end).toISOString() : "",
          },
        },
        weatherData: weatherData || undefined,
        itineraryData: generatedItinerary,
      };

      await saveItinerary(itineraryToSave);

      await queryClient.invalidateQueries({ queryKey: ['itineraries'], exact: true });
      await queryClient.prefetchQuery({ queryKey: ['itineraries'], queryFn: getSavedItineraries });
      
      toast({
        title: "Success",
        description: "Itinerary saved!",
        variant: "success",
      });

      router.push("/saved-trips");
    } catch (error: any) {
      console.error("Failed to save itinerary:", error);
      toast({
        title: "Error",
        description: "Failed to save itinerary. Please try again.",
        variant: "destructive",
      });
    }
  }, [formSnapshot, generatedItinerary, queryClient, router, toast]);

  return {
    generatedItinerary,
    formSnapshot,
    handleGenerateItinerary,
    handleSaveItinerary,
    setGeneratedItinerary,
    setFormSnapshot,
    creditBalance: balance,
    isCheckingCredits,
    isCreditBalanceLoaded,
    isOutOfCredits: isCreditBalanceLoaded && balance ? balance.remainingToday <= 0 : false,
    refetchCredits,
  };
};
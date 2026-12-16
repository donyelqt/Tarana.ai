'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { RouteData, LocationPoint } from '@/types/route-optimization';
import { createTomTomMap, getTomTomSDKStatus, resetTomTomService, changeMapStyle, type TomTomMapConfig, type MapStyle, MAP_STYLES, BAGUIO_CITY_COORDINATES, ZOOM_LEVELS, DEFAULT_MAP_PITCH } from '@/lib/integrations/tomtomMapUtils';
import RouteAnalysisLoader from './RouteAnalysisLoader';
import { resolveCameraTarget, applyCameraTarget } from './cameraTarget';
import { extractRouteCoordinates, toRouteLineFeature, routeGeometryFingerprint } from './routeGeometry';
import { clearPlottedMapState } from './teardown';
import { Loader2 } from 'lucide-react';
import { buildWaypointPopupHtml } from '../../lib/waypointPopupHtml';
import { buildMarkerElementHtml } from '../../lib/markerElementHtml';
import { buildEndpointPopupHtml } from '../../lib/endpointPopupHtml';

interface InteractiveRouteMapProps {
  initialCenter?: [number, number] | null;
  currentRoute: RouteData | null;
  alternativeRoutes: RouteData[];
  origin: LocationPoint | null;
  destination: LocationPoint | null;
  waypoints: LocationPoint[];
  planMode?: boolean;
  isLoading: boolean;
  onRouteSelect?: (routeId: string) => void;
  currentMapStyle?: MapStyle;
  onStyleChange?: (style: MapStyle) => void;
  onStyleChanging?: (changing: boolean) => void;
  recenterSignal?: number;
  zoomSignal?: number;
  tiltOn?: boolean;
  styleControlRef?: React.MutableRefObject<{ changeStyle: (style: MapStyle) => void } | null>;
}

declare global {
  interface Window {
    tt: any;
  }
}

const TOMTOM_CONFIG = {
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 1000,
};

export default function InteractiveRouteMap({
  initialCenter = null,
  currentRoute,
  alternativeRoutes,
  origin,
  destination,
  waypoints,
  planMode = false,
  isLoading,
  onRouteSelect,
  currentMapStyle: externalStyle,
  onStyleChange,
  onStyleChanging,
  recenterSignal,
  zoomSignal,

  tiltOn = true,
  styleControlRef,
}: InteractiveRouteMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const lastZoomSignalRef = useRef<number | undefined>(undefined);
  const initialCenterRef = useRef<[number, number] | null>(initialCenter);
  const mapInstanceRef = useRef<any>(null);
  const mapInitializingRef = useRef(false);
  const loadRetryTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const manualRetryTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const onRouteSelectRef = useRef(onRouteSelect);
  onRouteSelectRef.current = onRouteSelect;
  const currentMapStyle = externalStyle ?? 'main';
  const styleRef = useRef<MapStyle>(currentMapStyle);
  styleRef.current = currentMapStyle;
  const appliedStyleRef = useRef<MapStyle>(currentMapStyle);
  const [mapError, setMapError] = useState<string | null>(null);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [isSdkLoaded, setIsSdkLoaded] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [isChangingStyle, setIsChangingStyle] = useState(false);
  const markersRef = useRef<any[]>([]);

  useEffect(() => {
    if (recenterSignal === undefined || !mapInstanceRef.current || !isMapLoaded) return;
    const map = mapInstanceRef.current;
    applyCameraTarget(map, resolveCameraTarget({
      origin,
      destination,
      waypoints,
      routeCoords: currentRoute?.legs
        ?.flatMap((leg) => leg.geometry?.coordinates?.map((c) => [c.lng, c.lat]) || []) ?? [],
      singleZoom: ZOOM_LEVELS.STREET,
      homeCenter: BAGUIO_CITY_COORDINATES,
      homeZoom: ZOOM_LEVELS.CITY,
      maxFitZoom: 15,
      planMode,
    }), {
      homeCenter: BAGUIO_CITY_COORDINATES,
      homeZoom: ZOOM_LEVELS.CITY,
      maxFitZoom: 15,
      duration: 600,
    });
  }, [recenterSignal, isMapLoaded, currentRoute, origin, destination, waypoints, planMode]);

  useEffect(() => {
    if (zoomSignal === undefined || !mapInstanceRef.current || !isMapLoaded) return;
    if (lastZoomSignalRef.current === zoomSignal) return;
    const delta =
      lastZoomSignalRef.current === undefined ? 0 : zoomSignal - lastZoomSignalRef.current;
    lastZoomSignalRef.current = zoomSignal;
    if (delta === 0) return;

    const map = mapInstanceRef.current;
    const current = typeof map.getZoom === 'function' ? map.getZoom() : ZOOM_LEVELS.CITY;
    const min = typeof map.getMinZoom === 'function' ? map.getMinZoom() : ZOOM_LEVELS.WORLD;
    const max = typeof map.getMaxZoom === 'function' ? map.getMaxZoom() : ZOOM_LEVELS.BUILDING;
    const next = Math.min(Math.max(current + delta, min), max);
    if (next === current) return;
    map.easeTo?.({ zoom: next, duration: 300 });
  }, [zoomSignal, isMapLoaded]);
  useEffect(() => {
    if (!mapInstanceRef.current || !isMapLoaded) return;
    const map = mapInstanceRef.current;
    map.easeTo?.({
      pitch: tiltOn ? DEFAULT_MAP_PITCH : 0,
      duration: 600,
    });
  }, [tiltOn, isMapLoaded]);

  const initializeMap = useCallback(async () => {
    if (!mapRef.current || mapInstanceRef.current || mapInitializingRef.current) {
      return;
    }
    mapInitializingRef.current = true;

    try {

      const apiKey = process.env.NEXT_PUBLIC_TOMTOM_API_KEY;

      if (!apiKey) {
        throw new Error('TomTom API key is required');
      }


      const openOn = initialCenterRef.current;
      const mapConfig: TomTomMapConfig = {
        apiKey,
        container: mapRef.current,
        center: openOn ?? BAGUIO_CITY_COORDINATES,
        zoom: openOn ? ZOOM_LEVELS.STREET : ZOOM_LEVELS.CITY,
        style: styleRef.current,
        enable3D: false,
        enableTerrain: false,
        worldView: true, 
        minZoom: ZOOM_LEVELS.WORLD, 
        maxZoom: ZOOM_LEVELS.BUILDING 
      };

      const map = await createTomTomMap(mapConfig);
      if (!mapRef.current) {
        try { map.remove(); } catch {}
        return;
      }
      appliedStyleRef.current = styleRef.current;
      mapInstanceRef.current = map;


      setIsMapLoaded(true);
      setIsSdkLoaded(true);
      setMapError(null);
      setRetryCount(0);

    } catch (error) {
      console.error('Map initialization error:', error);

      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      setMapError(`Failed to initialize map: ${errorMessage}`);

      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
        } catch (cleanupError) {
          console.warn('Failed to clean up map instance:', cleanupError);
        }
        mapInstanceRef.current = null;
      }
    } finally {
      mapInitializingRef.current = false;
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadWithRetry = async (attempt: number = 1): Promise<void> => {
      if (!isMounted) return;

      try {
        setMapError(null);

        const sdkStatus = getTomTomSDKStatus();
        setIsSdkLoaded(sdkStatus.isLoaded);
        setRetryCount(sdkStatus.retryCount);

        if (sdkStatus.error) {
          throw new Error(sdkStatus.error);
        }

        if (isMounted) {
          await initializeMap();
        }
      } catch (error) {
        console.error(`Map loading attempt ${attempt} failed:`, error);

        if (!isMounted) return;

        if (attempt < TOMTOM_CONFIG.RETRY_ATTEMPTS) {
          setRetryCount(attempt);
          loadRetryTimerRef.current = setTimeout(() => {
            loadRetryTimerRef.current = undefined;
            if (isMounted) {
              loadWithRetry(attempt + 1);
            }
          }, TOMTOM_CONFIG.RETRY_DELAY * attempt);
        } else {
          const errorMessage = error instanceof Error ? error.message : 'Failed to load map after multiple attempts';
          setMapError(errorMessage);
        }
      }
    };

    loadWithRetry();

    return () => {
      isMounted = false;
      if (loadRetryTimerRef.current) { clearTimeout(loadRetryTimerRef.current); loadRetryTimerRef.current = undefined; }
      if (manualRetryTimerRef.current) { clearTimeout(manualRetryTimerRef.current); manualRetryTimerRef.current = undefined; }
      if (mapInstanceRef.current) {
        try {
          mapInstanceRef.current.remove();
        } catch (e) {
          console.warn('Error removing map on unmount:', e);
        }
        mapInstanceRef.current = null;
      }
    };
  }, [initializeMap]);

  const retryMapInitialization = useCallback(() => {
    setMapError(null);
    setIsMapLoaded(false);
    setIsSdkLoaded(false);
    setRetryCount(0);

    if (mapInstanceRef.current) {
      try {
        mapInstanceRef.current.remove();
      } catch (error) {
        console.warn('Failed to clean up existing map:', error);
      }
      mapInstanceRef.current = null;
    }

    resetTomTomService();

    clearTimeout(manualRetryTimerRef.current);
    manualRetryTimerRef.current = setTimeout(() => {
      manualRetryTimerRef.current = undefined;
      initializeMap();
    }, 100);
  }, [initializeMap]);

  const handleStyleChange = useCallback(async (newStyle: MapStyle) => {
    if (!mapInstanceRef.current || !mapRef.current || isChangingStyle || newStyle === appliedStyleRef.current) {
      return;
    }
    const previousStyle = appliedStyleRef.current;
    appliedStyleRef.current = newStyle;

    onStyleChanging?.(true);

    try {
      setIsChangingStyle(true);
      const apiKey = process.env.NEXT_PUBLIC_TOMTOM_API_KEY;

      console.log(`🎨 Changing map style from ${currentMapStyle} to ${newStyle}`);

      const newMapInstance = await changeMapStyle(
        mapInstanceRef.current,
        newStyle,
        apiKey,
        mapRef.current
      );

      mapInstanceRef.current = newMapInstance;
      onStyleChange?.(newStyle);

      console.log(`✅ Successfully changed map style to ${newStyle}`);
    } catch (error) {
      console.error('Failed to change map style:', error);
      const errorMessage = error instanceof Error ? error.message :
        typeof error === 'string' ? error :
          JSON.stringify(error, null, 2);
      console.error('Detailed error:', errorMessage);
      setMapError(`Failed to change map style: ${errorMessage}`);
      appliedStyleRef.current = previousStyle;
    } finally {
      setIsChangingStyle(false);
      onStyleChanging?.(false);
    }
  }, [currentMapStyle, isChangingStyle, onStyleChange, onStyleChanging]);

  useEffect(() => {
    if (styleControlRef) {
      styleControlRef.current = { changeStyle: (s: MapStyle) => { void handleStyleChange(s); } };
    }
    return () => {
      if (styleControlRef) styleControlRef.current = null;
    };
  }, [styleControlRef, handleStyleChange]);

  useEffect(() => {
    if (!isMapLoaded || isChangingStyle || mapError) return;
    if (externalStyle && externalStyle !== appliedStyleRef.current) {
      void handleStyleChange(externalStyle);
    }
  }, [externalStyle, isMapLoaded, isChangingStyle, mapError, handleStyleChange]);

  useEffect(() => {
    if (!mapInstanceRef.current || !isMapLoaded) return;

    const map = mapInstanceRef.current;

    if (isChangingStyle) return;

    clearPlottedMapState(map, markersRef)

    try {
        if (origin && window.tt.Marker && window.tt.Popup) {
          console.log('🟢 Adding modern origin marker:', origin);

          const originElement = document.createElement('div');
          originElement.className = 'origin-marker';
          originElement.innerHTML = buildMarkerElementHtml('origin');

          const originMarker = new window.tt.Marker({
            element: originElement,
            anchor: 'center'
          })
            .setLngLat([origin.lng, origin.lat])
            .setPopup(new window.tt.Popup({
              offset: 35,
              closeButton: true,
              closeOnClick: false,
              className: 'modern-popup'
            }).setHTML(buildEndpointPopupHtml({ kind: 'origin', name: origin.name, address: origin.address })))
            .addTo(map);

          markersRef.current.push(originMarker);
        }

        if (destination && window.tt.Marker && window.tt.Popup) {
          console.log('🔴 Adding modern destination marker:', destination);

          const destElement = document.createElement('div');
          destElement.className = 'destination-marker';
          destElement.innerHTML = buildMarkerElementHtml('destination');

          const destMarker = new window.tt.Marker({
            element: destElement,
            anchor: 'center'
          })
            .setLngLat([destination.lng, destination.lat])
            .setPopup(new window.tt.Popup({
              offset: 35,
              closeButton: true,
              closeOnClick: false,
              className: 'modern-popup'
            }).setHTML(buildEndpointPopupHtml({ kind: 'destination', name: destination.name, address: destination.address })))
            .addTo(map);

          markersRef.current.push(destMarker);
        }

      waypoints.forEach((waypoint, index) => {
        if (waypoint && window.tt.Marker && window.tt.Popup) {
          console.log(`🔵 Adding modern waypoint ${index + 1} marker:`, waypoint);

          const waypointElement = document.createElement('div');
          waypointElement.className = 'waypoint-marker';
          waypointElement.style.cursor = 'pointer';
          waypointElement.setAttribute('aria-hidden', 'true');
          waypointElement.innerHTML = buildMarkerElementHtml('waypoint', index);

          const waypointMarker = new window.tt.Marker({
            element: waypointElement,
            anchor: 'center'
          })
            .setLngLat([waypoint.lng, waypoint.lat])
            .setPopup(new window.tt.Popup({
              offset: 25,
              closeButton: true,
              closeOnClick: false,
              className: 'modern-popup'
            }).setHTML(buildWaypointPopupHtml(waypoint, index)))
            .addTo(map);

          markersRef.current.push(waypointMarker);
        }
      });


      applyCameraTarget(map, resolveCameraTarget({
        origin,
        destination,
        waypoints,
        singleZoom: ZOOM_LEVELS.STREET,
        homeCenter: BAGUIO_CITY_COORDINATES,
        homeZoom: ZOOM_LEVELS.CITY,
        maxFitZoom: 15,
        planMode,
      }), {
        homeCenter: BAGUIO_CITY_COORDINATES,
        homeZoom: ZOOM_LEVELS.CITY,
        maxFitZoom: 15,
        padding: 80,
        duration: 1500,
      });

    } catch (error) {
      console.warn('Error adding modern markers:', error);
      try {
        if (origin) {
          const m = new window.tt.Marker({ color: '#22c55e', scale: 1.2 })
            .setLngLat([origin.lng, origin.lat])
            .addTo(map);
          markersRef.current.push(m);
        }
        if (destination) {
          const m = new window.tt.Marker({ color: '#ef4444', scale: 1.2 })
            .setLngLat([destination.lng, destination.lat])
            .addTo(map);
          markersRef.current.push(m);
        }
      } catch (fallbackError) {
        console.warn('Fallback marker creation also failed:', fallbackError);
      }
    }

    alternativeRoutes.forEach((route, index) => {
      if (route.legs && Array.isArray(route.legs)) {
        try {
          const routeCoordinates = extractRouteCoordinates(route.legs)

          if (routeCoordinates.length > 0) {
            const sourceId = `route-alt-${index}`;
            const layerId = `route-alt-${index}`;

            map.addSource(sourceId, {
              type: 'geojson',
              data: toRouteLineFeature(routeCoordinates, route.id)
            });

            map.addLayer({
              id: layerId,
              type: 'line',
              source: sourceId,
              layout: {
                'line-join': 'round',
                'line-cap': 'round'
              },
              paint: {
                'line-color': '#ffd700',
                'line-width': 5,
                'line-opacity': 0.85,
                'line-dasharray': [3, 2]
              }
            });

            map.on('click', layerId, () => {
              onRouteSelectRef.current?.(route.id);
            });

            map.on('mouseenter', layerId, () => {
              const canvas = map.getCanvas();
              if (canvas) canvas.style.cursor = 'pointer';
            });

            map.on('mouseleave', layerId, () => {
              const canvas = map.getCanvas();
              if (canvas) canvas.style.cursor = '';
            });
          }
        } catch (error) {
          console.warn(`Error adding alternative route ${index}:`, error);
        }
      }
    });

    if (currentRoute && currentRoute.legs && Array.isArray(currentRoute.legs)) {
      try {
        const routeCoordinates = extractRouteCoordinates(currentRoute.legs)

        if (routeCoordinates.length > 0) {
          map.addSource('route-primary', {
            type: 'geojson',
            data: toRouteLineFeature(routeCoordinates, currentRoute.id)
          });

          map.addLayer({
            id: 'route-primary',
            type: 'line',
            source: 'route-primary',
            layout: {
              'line-join': 'round',
              'line-cap': 'round'
            },
            paint: {
              'line-color': '#0099ff',
              'line-width': 7,
              'line-opacity': 1.0
            }
          });


          map.on('mouseenter', 'route-primary', () => {
            const canvas = map.getCanvas();
            if (canvas) canvas.style.cursor = 'pointer';
          });

          map.on('mouseleave', 'route-primary', () => {
            const canvas = map.getCanvas();
            if (canvas) canvas.style.cursor = '';
          });

          map.on('click', 'route-primary', () => {
            onRouteSelectRef.current?.(currentRoute.id);
          });

          if (window.tt.LngLatBounds) {
            const bounds = new window.tt.LngLatBounds();
            routeCoordinates.forEach((coord: number[]) => bounds.extend(coord));
            map.fitBounds(bounds, { padding: 50 });
          }
        }
      } catch (error) {
        console.warn('Error adding primary route:', error);
      }
    }
  }, [currentRoute?.id, routeGeometryFingerprint(currentRoute), alternativeRoutes.map(r => `${r.id}:${routeGeometryFingerprint(r)}`).join('|'), origin?.id, origin?.name, origin?.address, origin?.lat, origin?.lng, destination?.id, destination?.name, destination?.address, destination?.lat, destination?.lng, waypoints.map(w => `${w.lat},${w.lng},${w.name},${w.imageSrc ?? ''},${w.desc ?? ''}`).join(';'), isMapLoaded, planMode, currentMapStyle]);


  if (mapError) {
    return (
      <div className="h-full flex items-center justify-center bg-gray-50 rounded-xl">
        <div className="text-center p-6 mx-2">
          <div className="text-red-500 text-lg font-medium mb-2">Map Error</div>
          <div className="text-gray-600 text-sm mb-4 max-w-sm">{mapError}</div>
          <button
            onClick={retryMapInitialization}
            className="px-4 py-2 bg-[#0066FF] text-white text-sm rounded-xl hover:bg-[#0052cc] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={retryCount >= TOMTOM_CONFIG.RETRY_ATTEMPTS}
          >
            {retryCount > 0 ? `Retry (${retryCount}/${TOMTOM_CONFIG.RETRY_ATTEMPTS})` : 'Retry'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-gray-100">
      <div ref={mapRef} className="w-full h-full">
        {!isMapLoaded && !mapError && (
          <div className="h-full flex items-center justify-center bg-muted/50">
            <div className="text-center p-6 bg-background rounded-xl shadow-md mx-2">
              <div className="flex items-center justify-center space-x-3 mb-4">
                <RouteAnalysisLoader size="md" showText={false} />
              </div>
              <div className="text-sm text-muted-foreground">
                {!isSdkLoaded
                  ? 'Getting map services ready.'
                  : 'Preparing route visualization.'
                }
              </div>
              {retryCount > 0 && (
                <div className="text-xs text-destructive mt-2">
                  Retry attempt {retryCount}/{TOMTOM_CONFIG.RETRY_ATTEMPTS}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {isLoading && isMapLoaded && (
        <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-10">
          <RouteAnalysisLoader size="md" text="Analyzing routes..." showText={true} />
        </div>
      )}

    </div>
  );
}




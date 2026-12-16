export type MarkerElementKind = 'origin' | 'destination' | 'waypoint'

export function buildMarkerElementHtml(kind: MarkerElementKind, index = 0): string {
  switch (kind) {
    case 'origin':
      return `
            <div style="
              position: absolute;
              top: -8px;
              left: -8px;
              width: 56px;
              height: 56px;
              border-radius: 50%;
              background: radial-gradient(circle, rgba(34, 197, 94, 0.2) 0%, rgba(34, 197, 94, 0.05) 70%, transparent 100%);
              animation: pulse-origin 2s ease-in-out infinite;
            "></div>
            
            <div style="
              position: absolute;
              top: 0;
              left: 0;
              width: 40px;
              height: 40px;
              background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
              border-radius: 50%;
              box-shadow: 
                0 4px 20px rgba(34, 197, 94, 0.4),
                0 2px 8px rgba(0, 0, 0, 0.1),
                inset 0 1px 0 rgba(255, 255, 255, 0.2);
              border: 2px solid rgba(255, 255, 255, 0.9);
              backdrop-filter: blur(10px);
              display: flex;
              align-items: center;
              justify-content: center;
            ">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" fill="white" opacity="0.9"/>
              </svg>
            </div>
            
            <div style="
              position: absolute;
              top: 4px;
              left: 4px;
              width: 32px;
              height: 32px;
              border-radius: 50%;
              background: linear-gradient(135deg, rgba(255, 255, 255, 0.3) 0%, transparent 50%);
              pointer-events: none;
            "></div>
          `
    case 'destination':
      return `
            <div style="
              position: absolute;
              top: -8px;
              left: -8px;
              width: 56px;
              height: 56px;
              border-radius: 50%;
              background: radial-gradient(circle, rgba(239, 68, 68, 0.2) 0%, rgba(239, 68, 68, 0.05) 70%, transparent 100%);
              animation: pulse-destination 2s ease-in-out infinite;
            "></div>
            
            <div style="
              position: absolute;
              top: 0;
              left: 0;
              width: 40px;
              height: 40px;
              background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
              border-radius: 50%;
              box-shadow: 
                0 4px 20px rgba(239, 68, 68, 0.4),
                0 2px 8px rgba(0, 0, 0, 0.1),
                inset 0 1px 0 rgba(255, 255, 255, 0.2);
              border: 2px solid rgba(255, 255, 255, 0.9);
              backdrop-filter: blur(10px);
              display: flex;
              align-items: center;
              justify-content: center;
            ">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill="white" opacity="0.9"/>
              </svg>
            </div>
            
            <div style="
              position: absolute;
              top: 4px;
              left: 4px;
              width: 32px;
              height: 32px;
              border-radius: 50%;
              background: linear-gradient(135deg, rgba(255, 255, 255, 0.3) 0%, transparent 50%);
              pointer-events: none;
            "></div>
          `
    case 'waypoint':
      return `
            <div style="
              position: absolute;
              top: -7px;
              left: -7px;
              width: 46px;
              height: 46px;
              box-sizing: border-box;
              border-radius: 50%;
              background: radial-gradient(circle, rgba(59, 130, 246, 0.15) 0%, rgba(59, 130, 246, 0.03) 70%, transparent 100%);
              border: 1px solid rgba(59, 130, 246, 0.22);
              pointer-events: none;
            "></div>
            
            <div style="
              position: absolute;
              top: 0;
              left: 0;
              width: 32px;
              height: 32px;
              background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
              border-radius: 50%;
              box-shadow: 
                0 3px 15px rgba(59, 130, 246, 0.3),
                0 1px 6px rgba(0, 0, 0, 0.1),
                inset 0 1px 0 rgba(255, 255, 255, 0.2);
              border: 2px solid rgba(255, 255, 255, 0.9);
              display: flex;
              align-items: center;
              justify-content: center;
              font-weight: 700;
              font-variant-numeric: tabular-nums;
              color: white;
              font-size: 12px;
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            ">
              ${index + 1}
            </div>
            
            <div style="
              position: absolute;
              top: 3px;
              left: 3px;
              width: 26px;
              height: 26px;
              border-radius: 50%;
              background: linear-gradient(135deg, rgba(255, 255, 255, 0.3) 0%, transparent 50%);
              pointer-events: none;
            "></div>
          `
  }
}

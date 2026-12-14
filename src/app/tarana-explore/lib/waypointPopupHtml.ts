import { escapeHtml } from './escapeHtml'
import type { LocationPoint } from '@/types/route-optimization'

export function buildWaypointPopupHtml(waypoint: LocationPoint, displayIndex: number): string {
  const stopNumber = displayIndex + 1
  const name = waypoint.name || `Stop ${stopNumber}`
  const address = waypoint.address || `Waypoint ${stopNumber}`
  const escName = escapeHtml(name)

  return `
    <div class="modern-popup-content">
      <div style="
        padding: 14px 18px;
        min-width: 200px;
        max-width: 280px;
        background: rgba(255, 255, 255, 0.95);
        backdrop-filter: blur(20px);
        border-radius: 14px;
        border: 1px solid rgba(255, 255, 255, 0.2);
        box-shadow:
          0 15px 30px rgba(0, 0, 0, 0.08),
          0 6px 12px rgba(0, 0, 0, 0.05),
          inset 0 1px 0 rgba(255, 255, 255, 0.4);
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      ">
        <div style="
          display: flex;
          align-items: center;
          margin-bottom: 10px;
          gap: 8px;
        ">
          <div style="
            width: 20px;
            height: 20px;
            background: linear-gradient(135deg, #3b82f6, #2563eb);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-size: 11px;
            font-weight: 700;
            box-shadow: 0 0 6px rgba(59, 130, 246, 0.3);
          ">${stopNumber}</div>
          <div style="
            font-weight: 600;
            color: #1f2937;
            font-size: 13px;
            letter-spacing: -0.01em;
          ">Waypoint ${stopNumber}</div>
        </div>
        ${waypoint.imageSrc
          ? `<img src="${escapeHtml(waypoint.imageSrc)}" alt="${escName}" style="width: 100%; height: 96px; object-fit: cover; border-radius: 10px; margin-bottom: 8px;" />`
          : ''}
        <div style="
          font-size: 14px;
          color: #111827;
          font-weight: 500;
          margin-bottom: 5px;
          line-height: 1.4;
        ">${escName}</div>
        <div style="
          font-size: 12px;
          color: #6b7280;
          line-height: 1.3;
          opacity: 0.8;
        ">${escapeHtml(address)}</div>
        ${waypoint.desc
          ? `<div style="
              font-size: 12px;
              color: #4b5563;
              line-height: 1.4;
              margin-top: 6px;
            ">${escapeHtml(waypoint.desc)}</div>`
          : ''}
      </div>
    </div>`
}
import { escapeHtml } from './escapeHtml'
import type { LocationPoint } from '@/types/route-optimization'

const CARD_SHADOW = '0 12px 28px rgba(0, 0, 0, 0.12), 0 2px 6px rgba(0, 0, 0, 0.08)'
const STOP_BADGE_STYLE = `
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 22px;
  padding: 0 8px;
  gap: 4px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.94);
  backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.6);
  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.16);
  color: #1d4ed8;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.01em;
  line-height: 1;
`

export function buildWaypointPopupHtml(waypoint: LocationPoint, displayIndex: number): string {
  const stopNumber = displayIndex + 1
  const name = waypoint.name || `Stop ${stopNumber}`
  const address = waypoint.address || `Waypoint ${stopNumber}`
  const escName = escapeHtml(name)

  const stopBadge = `<div style="${STOP_BADGE_STYLE}">${stopNumber}</div>`

  const media = waypoint.imageSrc
    ? `<div style="position: relative; line-height: 0;"><img src="${escapeHtml(waypoint.imageSrc)}" alt="${escName}" style="width: 100%; height: 96px; object-fit: cover; display: block;" /><div style="position: absolute; top: 8px; left: 8px;${STOP_BADGE_STYLE}">${stopNumber}</div></div>`
    : ''

  const badgeRow = waypoint.imageSrc
    ? ''
    : `<div style="margin-bottom: 8px;">${stopBadge}</div>`

  const tags = waypoint.tags?.length
    ? `<div role="list" style="display: flex; flex-wrap: wrap; gap: 4px; margin-top: 8px;">${waypoint.tags
        .map(
          (tag) =>
            `<span role="listitem" style="display: inline-flex; align-items: center; padding: 2px 6px; border-radius: 6px; background: rgba(59, 130, 246, 0.1); color: #374151; font-size: 11px; font-weight: 500; line-height: 1.3;">${escapeHtml(tag)}</span>`,
        )
        .join('')}</div>`
    : ''

  return `<div class="modern-popup-content">
  <div style="
    position: relative;
    overflow: hidden;
    min-width: 200px;
    max-width: 280px;
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(20px);
    border: 1px solid rgba(255, 255, 255, 0.24);
    border-radius: 14px;
    box-shadow: ${CARD_SHADOW};
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  ">
    ${media}
    <div style="padding: 12px 14px 14px;">
      ${badgeRow}
      <div style="
        font-size: 14px;
        font-weight: 600;
        color: #111827;
        line-height: 1.3;
        letter-spacing: -0.01em;
        margin-bottom: 4px;
      ">${escName}</div>
      <div style="
        font-size: 12px;
        color: #4b5563;
        line-height: 1.3;
      ">${escapeHtml(address)}</div>
      ${waypoint.desc
        ? `<div style="
            display: -webkit-box;
            -webkit-box-orient: vertical;
            -webkit-line-clamp: 4;
            overflow: hidden;
            font-size: 12px;
            color: #4b5563;
            line-height: 1.4;
            margin-top: 8px;
          ">${escapeHtml(waypoint.desc)}</div>`
        : ''}
      ${tags}
    </div>
  </div>
</div>`
}
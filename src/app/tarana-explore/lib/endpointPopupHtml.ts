import { escapeHtml } from './escapeHtml'

export type EndpointPopupKind = 'origin' | 'destination'

export interface EndpointPopupInput {
  kind: EndpointPopupKind
  name?: string | null
  address?: string | null
}

const ENDPOINT_STYLES: Record<
  EndpointPopupKind,
  { gradient: string; shadow: string; label: string; nameFallback: string; addressFallback: string }
> = {
  origin: {
    gradient: 'linear-gradient(135deg, #22c55e, #16a34a)',
    shadow: '0 0 8px rgba(34, 197, 94, 0.4)',
    label: 'Starting Point',
    nameFallback: 'Origin',
    addressFallback: 'Starting location',
  },
  destination: {
    gradient: 'linear-gradient(135deg, #ef4444, #dc2626)',
    shadow: '0 0 8px rgba(239, 68, 68, 0.4)',
    label: 'Destination',
    nameFallback: 'Destination',
    addressFallback: 'End location',
  },
}

export function buildEndpointPopupHtml(input: EndpointPopupInput): string {
  const style = ENDPOINT_STYLES[input.kind]
  const name = input.name || style.nameFallback
  const address = input.address || style.addressFallback
  return `
              <div class="modern-popup-content">
                <div style="
                  padding: 16px 20px;
                  min-width: 220px;
                  background: rgba(255, 255, 255, 0.95);
                  backdrop-filter: blur(20px);
                  border-radius: 16px;
                  border: 1px solid rgba(255, 255, 255, 0.2);
                  box-shadow: 
                    0 20px 40px rgba(0, 0, 0, 0.1),
                    0 8px 16px rgba(0, 0, 0, 0.06),
                    inset 0 1px 0 rgba(255, 255, 255, 0.4);
                  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                ">
                  <div style="
                    display: flex;
                    align-items: center;
                    margin-bottom: 12px;
                    gap: 8px;
                  ">
                    <div style="
                      width: 8px;
                      height: 8px;
                      background: ${style.gradient};
                      border-radius: 50%;
                      box-shadow: ${style.shadow};
                    "></div>
                    <div style="
                      font-weight: 600;
                      color: #1f2937;
                      font-size: 14px;
                      letter-spacing: -0.01em;
                    ">${style.label}</div>
                  </div>
                  <div style="
                    font-size: 15px;
                    color: #111827;
                    font-weight: 500;
                    margin-bottom: 6px;
                    line-height: 1.4;
                  ">${escapeHtml(name)}</div>
                  <div style="
                    font-size: 13px;
                    color: #6b7280;
                    line-height: 1.3;
                    opacity: 0.8;
                  ">${escapeHtml(address)}</div>
                </div>
              </div>
            `
}

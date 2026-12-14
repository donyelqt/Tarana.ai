
import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DynamicIsland from '../DynamicIsland'

jest.mock('framer-motion', () => {
  const ReactLib = jest.requireActual<typeof import('react')>('react')
  const MOTION_ONLY_PROPS = new Set([
    'animate', 'initial', 'exit', 'transition', 'layout', 'layoutId',
    'variants', 'whileHover', 'whileTap', 'whileFocus', 'whileInView',
    'onAnimationStart', 'onAnimationComplete', 'drag',
  ])
  const create = (tag: string) =>
    ReactLib.forwardRef<unknown, Record<string, unknown>>((props, ref) => {
      const clean: Record<string, unknown> = {}
      Object.keys(props).forEach((k) => {
        if (!MOTION_ONLY_PROPS.has(k)) clean[k] = props[k]
      })
      return ReactLib.createElement(tag, { ...clean, ref })
    })
  return {
    __esModule: true,
    motion: new Proxy({} as Record<string, unknown>, {
      get: (_t, tag: string) => create(tag),
    }),
    AnimatePresence: ({ children }: { children: React.ReactNode }) => children,
  }
})

beforeAll(() => {
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
})

const islandShell = () =>
  screen.getByTestId('island-content').parentElement?.parentElement as HTMLElement

describe('DynamicIsland clipping', () => {
  it('never clips its content while expanded, so controls stay tappable', () => {
    render(
      <DynamicIsland expanded compact={<span>Where to?</span>}>
        <div data-testid="island-content">
          <button type="button">Clear to</button>
        </div>
      </DynamicIsland>,
    )

    expect(islandShell()).toHaveStyle({ overflow: 'visible' })
  })

  it('clips the collapsed pill so content does not bleed out of the lozenge', () => {
    render(
      <DynamicIsland expanded={false} compact={<span>Where to?</span>}>
        <div data-testid="island-content">hidden</div>
      </DynamicIsland>,
    )

    expect(islandShell()).toHaveStyle({ overflow: 'hidden' })
  })

  it('keeps the expanded content interactive (pointer-events auto)', () => {
    render(
      <DynamicIsland expanded compact={<span>Where to?</span>}>
        <div data-testid="island-content">
          <button type="button">Clear to</button>
        </div>
      </DynamicIsland>,
    )
    expect(screen.getByRole('button', { name: 'Clear to' })).toBeInTheDocument()
    expect(screen.getByTestId('island-content').parentElement).toHaveStyle({ pointerEvents: 'auto' })
  })

  it('makes collapsed content inert so invisible controls cannot be clicked or tabbed to', () => {
    const onHiddenClick = jest.fn()
    render(
      <DynamicIsland expanded={false} compact={<span>Plan a trip</span>}>
        <div data-testid="island-content">
          <div className="pointer-events-auto">
            <button type="button" onClick={onHiddenClick}>Start date</button>
          </div>
        </div>
      </DynamicIsland>,
    )

    const contentWrapper = screen.getByTestId('island-content').parentElement as HTMLElement
    expect(contentWrapper.hasAttribute('inert')).toBe(true)
    expect(islandShell()).toHaveStyle({ overflow: 'hidden' })
    expect(screen.getByRole('button', { name: 'Start date' }).closest('[inert]')).not.toBeNull()
  })

  it('removes inert when expanded so controls work again', () => {
    render(
      <DynamicIsland expanded compact={<span>Plan a trip</span>}>
        <div data-testid="island-content">form</div>
      </DynamicIsland>,
    )
    const contentWrapper = screen.getByTestId('island-content').parentElement as HTMLElement
    expect(contentWrapper.hasAttribute('inert')).toBe(false)
  })

  it('measures its content height so the expanded island fits the whole form', () => {
    const observe = jest.fn()
    const disconnect = jest.fn()
    const originalResizeObserver = global.ResizeObserver
    global.ResizeObserver = class {
      constructor(callback: ResizeObserverCallback) {
        observe()
        callback([{ target: { offsetHeight: 420 } } as unknown as ResizeObserverEntry] as never, this as never)
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver

    try {
      render(
        <DynamicIsland expanded compact={<span>Plan a trip</span>}>
          <div data-testid="island-content">tall form</div>
        </DynamicIsland>,
      )
      expect(observe).toHaveBeenCalled()
      expect(screen.getByTestId('island-content').parentElement).not.toBeNull()
      expect(islandShell()).toHaveStyle({ overflow: 'visible' })
      expect(disconnect).not.toHaveBeenCalled()
    } finally {
      global.ResizeObserver = originalResizeObserver
    }
  })
})
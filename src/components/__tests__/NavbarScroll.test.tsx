import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import Navbar from '../Navbar';

let mockPathname = '/';

jest.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
}));

jest.mock('next/image', () => ({
  __esModule: true,
  default: (props: Record<string, unknown>) => <img {...props} />,
}));

jest.mock('@/lib/sound/SoundProvider', () => ({
  useInterfaceSound: () => ({ enabled: true, setEnabled: jest.fn() }),
}));

function scrollTo(y: number) {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
  fireEvent.scroll(window);
}

function nav(): HTMLElement {
  const el = document.querySelector('nav');
  if (!el) throw new Error('nav not found');
  return el as HTMLElement;
}

describe('Navbar hide on scroll down', () => {
  beforeEach(() => {
    scrollTo(0);
  });

  afterEach(() => {
    mockPathname = '/';
  });

  it('hides after scrolling down past the navbar', () => {
    render(<Navbar />);
    scrollTo(400);
    expect(nav()).toHaveClass('-translate-y-full');
  });

  it('reappears when scrolling up', () => {
    render(<Navbar />);
    scrollTo(400);
    scrollTo(300);
    expect(nav()).not.toHaveClass('-translate-y-full');
  });

  it('stays visible near the top', () => {
    render(<Navbar />);
    scrollTo(400);
    scrollTo(20);
    expect(nav()).not.toHaveClass('-translate-y-full');
  });

  it('removes hidden links from the accessibility tree while hidden', () => {
    render(<Navbar />);
    scrollTo(400);
    expect(screen.queryAllByRole('link', { name: /home/i })).toHaveLength(0);
    expect(nav()).toHaveAttribute('inert');
    expect(nav()).toHaveAttribute('aria-hidden', 'true');
  });

  it('also hides on non-landing pages using this navbar', () => {
    mockPathname = '/about';
    render(<Navbar />);
    scrollTo(400);
    expect(nav()).toHaveClass('-translate-y-full');
    scrollTo(300);
    expect(nav()).not.toHaveClass('-translate-y-full');
  });
});

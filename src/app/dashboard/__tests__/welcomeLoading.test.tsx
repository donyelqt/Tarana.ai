import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { ToastProvider } from '@/components/ui/use-toast';
import { SoundProvider } from '@/lib/sound/SoundProvider';
import { SidebarProvider } from '@/components/Sidebar';
import Dashboard from '../page';

jest.mock('next-auth/react', () => ({
  useSession: () => ({ data: null, status: 'loading' }),
  signOut: jest.fn(),
}));

jest.mock('next/image', () => ({
  __esModule: true,
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  default: (props: Record<string, unknown>) => <img {...props} />,
}));

jest.mock('framer-motion', () => ({
  motion: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    span: (props: any) => <span {...props} />,
  },
  useReducedMotion: () => true,
}));

jest.mock('public', () => ({ noProfile: '/stub-profile.png' }), { virtual: true });

jest.mock('../../../../public/images/taranaai2.png', () => '/stub-taranaai2.png', {
  virtual: true,
});

jest.mock('@/lib/data/supabaseMeals', () => ({
  getSavedMeals: async () => [],
}));

function renderDashboard() {
  global.fetch = jest.fn(async () => ({ ok: true, json: async () => ({}) })) as unknown as typeof fetch;
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <SidebarProvider><SoundProvider><ToastProvider>
        <Dashboard />
      </ToastProvider></SoundProvider></SidebarProvider>
    </QueryClientProvider>
  );
}

describe('dashboard session loading state', () => {
  it('shows the Tarana.ai logo instead of a spin loader', () => {
    const { container } = renderDashboard();
    expect(screen.getByAltText('Tarana.ai')).toBeInTheDocument();
    expect(container.querySelector('.animate-spin')).toBeNull();
  });
});

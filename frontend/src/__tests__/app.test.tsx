import '@testing-library/jest-dom/vitest';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';

const renderAt = (route: string) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[route]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>
  );
};

describe('Local Connect Frontend Smoke & Routing Tests', () => {
  it('renders the Homepage hero headline and primary CTAs', () => {
    renderAt('/');
    expect(screen.getByText('Find Trusted Local Services Near You.')).toBeInTheDocument();
    expect(screen.getByText('Explore Services')).toBeInTheDocument();
  });

  it('renders the Login page', () => {
    renderAt('/login');
    expect(screen.getByText('Sign in to your account')).toBeInTheDocument();
  });

  it('renders the Provider registration onboarding page', () => {
    renderAt('/become-provider');
    expect(screen.getByText('Become a Verified Local Connect Provider')).toBeInTheDocument();
  });

  it('renders the AI Service Matchmaker page', () => {
    renderAt('/ai-assistant');
    expect(screen.getByText('AI Service Matchmaker')).toBeInTheDocument();
  });
});

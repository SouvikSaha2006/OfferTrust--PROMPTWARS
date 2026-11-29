import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from '../App';

describe('OfferTrust WCAG 2.1 AA Accessibility', () => {
  it('renders semantic landmarks, skip-link, accessible form labels, and WAI-ARIA tabs', () => {
    render(<App />);

    // Skip to main content link
    const skipLink = screen.getByRole('link', { name: /skip to main content/i });
    expect(skipLink).toBeTruthy();
    expect(skipLink.getAttribute('href')).toBe('#main-content');

    // Semantic landmarks
    expect(screen.getByRole('banner')).toBeTruthy(); // <header>
    expect(screen.getByRole('main')).toBeTruthy(); // <main>

    // Accessible form label on Public Offer Verifier Bar
    const offerInput = screen.getByLabelText(/public offer verifier bar/i);
    expect(offerInput).toBeTruthy();

    // Accessible form labels on Sign In form
    expect(screen.getByLabelText(/email address/i)).toBeTruthy();
    expect(screen.getByLabelText(/password/i)).toBeTruthy();

    // WAI-ARIA tablist and tabs
    const portalTablist = screen.getByRole('tablist', { name: /offertrust portal tabs/i });
    expect(portalTablist).toBeTruthy();

    const tabs = screen.getAllByRole('tab');
    expect(tabs.length).toBeGreaterThanOrEqual(5);

    const candidateTab = screen.getByRole('tab', { name: /candidate portal/i });
    expect(candidateTab.getAttribute('aria-selected')).toBe('true');
  });
});

import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { VerdictBadge } from './VerdictBadge';

describe('VerdictBadge', () => {
  it('renders a clear label for each verdict', () => {
    render(
      <div>
        <VerdictBadge verdict="suitable" />
        <VerdictBadge verdict="suitable_with_improvements" />
        <VerdictBadge verdict="not_recommended" />
      </div>,
    );

    expect(screen.getByText('Suitable')).toBeInTheDocument();
    expect(screen.getByText('Suitable with improvements')).toBeInTheDocument();
    expect(screen.getByText('Not recommended')).toBeInTheDocument();
  });
});

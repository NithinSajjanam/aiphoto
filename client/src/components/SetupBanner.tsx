import { AlertCircle } from 'lucide-react';
import type { HealthResponse } from '../types/analysis';

interface SetupBannerProps {
  health: HealthResponse | null;
  healthError: boolean;
  loading: boolean;
}

export function SetupBanner({ health, healthError, loading }: SetupBannerProps) {
  if (loading) return null;

  if (healthError || !health) {
    return (
      <div className="no-print mb-6 flex items-start gap-3 rounded-[22px] border border-danger/15 bg-danger-soft px-4 py-4 text-sm text-danger sm:px-5">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
        <div>
          <p className="font-semibold">The API server is not reachable.</p>
          <p className="mt-1 leading-relaxed text-danger/85">
            Start the project with <code className="rounded bg-white/60 px-1.5 py-0.5 font-mono text-xs">npm run dev</code>{' '}
            and reload this page.
          </p>
        </div>
      </div>
    );
  }

  return null;
}

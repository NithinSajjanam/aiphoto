import { Aperture, Camera, Images, Lock } from 'lucide-react';
import type { WorkspaceMode } from '../types/ui';

interface HeaderProps {
  mode: WorkspaceMode;
  onModeChange: (mode: WorkspaceMode) => void;
}

export function Header({ mode, onModeChange }: HeaderProps) {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur-xl">
      <div className="mx-auto flex h-[74px] max-w-7xl items-center justify-between gap-3 px-5 sm:px-8">
        <a href="#top" className="flex shrink-0 items-center gap-2.5" aria-label="DatePe Photo Coach home">
          <span className="relative grid h-9 w-9 place-items-center rounded-[13px] bg-ink text-white shadow-[0_6px_18px_-8px_rgba(28,26,23,0.7)]">
            <Aperture className="h-[19px] w-[19px]" strokeWidth={1.9} />
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-accent ring-2 ring-paper" />
          </span>
          <span className="font-display text-[28px] leading-none tracking-[-0.01em] text-ink">DatePe</span>
          <span className="hidden rounded-full border border-line bg-white/70 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.15em] text-muted xl:inline">
            Photo coach
          </span>
        </a>

        <nav
          aria-label="Photo coach mode"
          className="flex items-center rounded-full border border-line bg-white/75 p-1 shadow-[0_8px_24px_-16px_rgba(28,26,23,0.4)]"
        >
          <button
            type="button"
            onClick={() => onModeChange('analyze')}
            aria-pressed={mode === 'analyze'}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-semibold transition sm:gap-2 sm:px-4 ${
              mode === 'analyze' ? 'bg-ink text-white shadow-sm' : 'text-ink-soft hover:bg-paper'
            }`}
          >
            <Camera className="h-4 w-4" />
            Analyze
          </button>
          <button
            type="button"
            onClick={() => onModeChange('compare')}
            aria-pressed={mode === 'compare'}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-semibold transition sm:gap-2 sm:px-4 ${
              mode === 'compare' ? 'bg-ink text-white shadow-sm' : 'text-ink-soft hover:bg-paper'
            }`}
          >
            <Images className="h-4 w-4" />
            Compare
            <span
              className={`hidden rounded-full px-1.5 py-0.5 text-[10px] leading-none sm:inline ${
                mode === 'compare' ? 'bg-white/15 text-white' : 'bg-paper text-muted'
              }`}
            >
              3
            </span>
          </button>
        </nav>

        <div className="hidden items-center gap-2 text-xs font-medium text-muted lg:flex">
          <Lock className="h-3.5 w-3.5" />
          Private by design
        </div>
      </div>
    </header>
  );
}

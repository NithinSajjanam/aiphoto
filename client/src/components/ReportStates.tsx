import {
  AlertCircle,
  CheckCircle2,
  Info,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

export function IdleReport() {
  const steps = [
    { number: '01', title: 'Add a photo', text: 'A clear photo, up to 10 MB.' },
    { number: '02', title: 'We read the frame', text: 'Light, focus, framing and more.' },
    { number: '03', title: 'You get a plan', text: 'A score, reasons and next steps.' },
  ];

  return (
    <div className="flex min-h-[440px] flex-col justify-center">
      <span className="inline-flex w-fit items-center gap-2 rounded-full border border-line bg-paper px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
        <Sparkles className="h-3.5 w-3.5 text-accent" />
        What you get
      </span>

      <blockquote className="mt-6 max-w-[15ch] font-display text-[clamp(2.8rem,5.2vw,4.25rem)] leading-[0.93] tracking-[-0.028em] text-ink">
        We rate the <span className="italic text-accent">photograph</span>, never the person.
      </blockquote>

      <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-ink-soft">
        A vision model describes what it sees. A fixed, weighted scoring engine checks those observations and turns
        them into a clear rating out of 10.
      </p>

      <ol className="mt-8 grid gap-5 border-t border-line pt-5 sm:grid-cols-3">
        {steps.map((step) => (
          <li key={step.number}>
            <span className="font-mono text-[11px] font-medium text-accent">{step.number}</span>
            <p className="mt-2 text-sm font-semibold text-ink">{step.title}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted">{step.text}</p>
          </li>
        ))}
      </ol>

      <p className="mt-7 flex items-start gap-2 text-xs leading-relaxed text-muted">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sage" />
        Private analysis. No face recognition, no identity detection, and no stored photos.
      </p>
    </div>
  );
}

export function ReadyReport({ file }: { file: File }) {
  return (
    <div className="flex min-h-[440px] flex-col justify-center">
      <span className="inline-flex w-fit items-center gap-2 rounded-full border border-sage/20 bg-sage-soft px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-sage">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Photo ready
      </span>

      <h2 className="mt-6 max-w-[13ch] font-display text-[clamp(2.8rem,5vw,4.25rem)] leading-[0.93] tracking-[-0.028em] text-ink">
        One click from a clearer picture.
      </h2>

      <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-ink-soft">
        {file.name} is ready. We will check eight photographic signals, calculate the weighted score and show you what
        to change first.
      </p>

      <ul className="mt-7 space-y-3 text-sm text-ink-soft">
        {[
          'The photograph is judged, not your looks or identity.',
          'AI observations must pass a strict schema before scoring.',
          'Every rule correction is shown in the final report.',
        ].map((item) => (
          <li key={item} className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sage" />
            {item}
          </li>
        ))}
      </ul>

      <div className="mt-7 flex items-start gap-3 rounded-2xl border border-line bg-paper/75 p-4 text-xs leading-relaxed text-muted">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-soft" />
        <p>
          Your file stays in this browser until you press <strong className="font-semibold text-ink-soft">Analyze photo</strong>.
          The server removes EXIF metadata, auto-orients the image and sends a resized copy to the AI provider.
        </p>
      </div>
    </div>
  );
}

export function LoadingReport() {
  return (
    <div role="status" aria-live="polite" className="flex min-h-[440px] flex-col justify-center">
      <span className="inline-flex w-fit items-center gap-2 rounded-full border border-line bg-paper px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink-soft">
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-accent/25 border-t-accent" />
        Analyzing your photo
      </span>

      <h2 className="mt-6 max-w-[15ch] font-display text-[clamp(2.8rem,5vw,4.25rem)] leading-[0.93] tracking-[-0.028em] text-ink">
        Reading light, framing and detail.
      </h2>

      <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-ink-soft">
        This usually takes a few seconds. We only show a result after the AI response passes validation.
      </p>

      <div className="mt-8 grid items-center gap-6 sm:grid-cols-[140px_1fr]">
        <div
          className="mx-auto grid h-[140px] w-[140px] place-items-center rounded-full border-[10px] border-[#f0ebe4]"
          aria-hidden="true"
        >
          <div className="h-[92px] w-[92px] animate-pulse rounded-full bg-paper" />
        </div>
        <div className="space-y-3" aria-hidden="true">
          <div className="h-5 w-2/3 animate-pulse rounded-full bg-[#f0ebe4]" />
          <div className="h-3.5 w-full animate-pulse rounded-full bg-[#f3eee8]" />
          <div className="h-3.5 w-5/6 animate-pulse rounded-full bg-[#f3eee8]" />
          <div className="flex gap-2 pt-2">
            <div className="h-7 w-24 animate-pulse rounded-full bg-[#f0ebe4]" />
            <div className="h-7 w-28 animate-pulse rounded-full bg-[#f3eee8]" />
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3" aria-hidden="true">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="rounded-2xl border border-line bg-white/60 p-4">
            <div className="h-3 w-1/2 animate-pulse rounded-full bg-[#f0ebe4]" />
            <div className="mt-3 h-2 w-full animate-pulse rounded-full bg-[#f3eee8]" />
          </div>
        ))}
      </div>
    </div>
  );
}

interface ErrorPanelProps {
  message: string;
  code?: string;
  onRetry: () => void;
  entity?: 'photo' | 'photos';
}

export function ErrorPanel({ message, code, onRetry, entity = 'photo' }: ErrorPanelProps) {
  return (
    <div role="alert" className="flex min-h-[440px] flex-col justify-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-danger-soft text-danger">
        <AlertCircle className="h-5 w-5" />
      </span>
      <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.18em] text-danger">Analysis interrupted</p>
      <h2 className="mt-2 max-w-[15ch] font-display text-[clamp(2.6rem,4.6vw,4rem)] leading-[0.95] tracking-[-0.025em] text-ink">
        We could not finish this report.
      </h2>
      <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-ink-soft">{message}</p>

      {code === 'ai_not_configured' && (
        <p className="mt-4 max-w-lg rounded-2xl border border-amber/20 bg-amber-soft p-3.5 text-sm leading-relaxed text-amber">
          Add <code className="font-mono text-xs">GEMINI_API_KEY</code>,{' '}
          <code className="font-mono text-xs">OPENAI_API_KEY</code> or{' '}
          <code className="font-mono text-xs">NVIDIA_API_KEY</code> to the root <code className="font-mono text-xs">.env</code>{' '}
          file, then restart the server.
        </p>
      )}

      <div className="mt-7">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-accent"
        >
          <RefreshCw className="h-4 w-4" />
          Try again
        </button>
      </div>
      <p className="mt-4 text-xs text-muted">
        {entity === 'photos'
          ? 'Your selected photos are still here. Nothing was saved.'
          : 'Your selected photo is still here. Nothing was saved.'}
      </p>
    </div>
  );
}

export function CompareEmptyState() {
  return (
    <div className="mt-8 rounded-[24px] border border-dashed border-line bg-paper/50 px-6 py-8 text-center">
      <p className="font-display text-2xl text-ink">Your ranking will appear here.</p>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
        Add three photos above. Each one gets its own full analysis, rating and verdict before the order is calculated.
      </p>
    </div>
  );
}

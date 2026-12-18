import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Info,
  Lightbulb,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { ApiError, createQuickFix, precheckPhoto } from '../services/api';
import type { PrecheckResult, PrecheckStatus, QuickFixPreview } from '../types/analysis';

interface FrameLabProps {
  file: File;
  previewUrl: string | null;
}

const STATUS_META: Record<
  PrecheckStatus,
  { label: string; badgeClass: string; Icon: typeof CheckCircle2 }
> = {
  pass: { label: 'Pass', badgeClass: 'border-sage/20 bg-sage-soft text-sage', Icon: CheckCircle2 },
  warn: { label: 'Improve', badgeClass: 'border-amber/20 bg-amber-soft text-amber', Icon: Info },
  fix: { label: 'Fix first', badgeClass: 'border-danger/15 bg-danger-soft text-danger', Icon: AlertCircle },
};

const CROPS = [
  { label: 'Square', ratio: '1:1', frameClass: 'aspect-square' },
  { label: 'Profile card', ratio: '4:5', frameClass: 'aspect-[4/5]' },
  { label: 'Tall', ratio: '3:4', frameClass: 'aspect-[3/4]' },
];

function errorMessage(cause: unknown, fallback: string): string {
  return cause instanceof ApiError ? cause.message : fallback;
}

export function FrameLab({ file, previewUrl }: FrameLabProps) {
  const [precheck, setPrecheck] = useState<PrecheckResult | null>(null);
  const [checkLoading, setCheckLoading] = useState(true);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [checkAttempt, setCheckAttempt] = useState(0);

  const [quickFix, setQuickFix] = useState<QuickFixPreview | null>(null);
  const [fixLoading, setFixLoading] = useState(false);
  const [fixError, setFixError] = useState<string | null>(null);
  const activeFileRef = useRef(file);
  activeFileRef.current = file;

  useEffect(() => {
    let active = true;
    setPrecheck(null);
    setCheckError(null);
    setCheckLoading(true);
    setQuickFix(null);
    setFixError(null);
    setFixLoading(false);

    precheckPhoto(file)
      .then((result) => {
        if (active) setPrecheck(result);
      })
      .catch((cause) => {
        if (active) setCheckError(errorMessage(cause, 'We could not check this photo. Please try again.'));
      })
      .finally(() => {
        if (active) setCheckLoading(false);
      });

    return () => {
      active = false;
    };
  }, [file, checkAttempt]);

  const runQuickFix = async () => {
    const requestedFile = file;
    setFixLoading(true);
    setFixError(null);
    try {
      const preview = await createQuickFix(requestedFile);
      if (activeFileRef.current === requestedFile) setQuickFix(preview);
    } catch (cause) {
      if (activeFileRef.current === requestedFile) {
        setFixError(errorMessage(cause, 'We could not build the preview. Please try again.'));
      }
    } finally {
      if (activeFileRef.current === requestedFile) setFixLoading(false);
    }
  };

  const fixSrc = quickFix ? `data:${quickFix.mimeType};base64,${quickFix.dataBase64}` : null;

  return (
    <section
      id="frame-lab"
      aria-labelledby="frame-lab-title"
      className="no-print mt-10 rounded-[32px] border border-line bg-white p-6 shadow-[0_36px_90px_-56px_rgba(28,26,23,0.55)] sm:p-8 lg:p-10"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="flex flex-wrap items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
            <Sparkles className="h-3.5 w-3.5" />
            Instant frame check
            <span className="rounded-full border border-sage/20 bg-sage-soft px-2.5 py-0.5 text-[10px] tracking-[0.1em] text-sage">
              Works without an AI key
            </span>
          </p>
          <h2
            id="frame-lab-title"
            className="mt-2.5 max-w-[18ch] font-display text-[clamp(2.2rem,4vw,3.25rem)] leading-[0.96] tracking-[-0.025em] text-ink"
          >
            Check the frame before the AI.
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-ink-soft">
          Five objective checks measured directly from your file: resolution, exposure, contrast, detail and shape.
          This is a technical pre-check measured by rules, not your presentation score.
        </p>
      </div>

      {checkLoading && (
        <div role="status" aria-live="polite" className="mt-7">
          <div className="rounded-[26px] bg-ink/95 p-6" aria-hidden="true">
            <div className="flex items-center gap-4">
              <div className="h-[88px] w-[88px] animate-pulse rounded-full bg-white/10" />
              <div className="space-y-2.5">
                <div className="h-4 w-40 animate-pulse rounded-full bg-white/15" />
                <div className="h-3 w-64 max-w-full animate-pulse rounded-full bg-white/10" />
              </div>
            </div>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((item) => (
              <div key={item} className="rounded-[22px] border border-line bg-paper/40 p-5">
                <div className="h-3 w-24 animate-pulse rounded-full bg-[#ebe4da]" />
                <div className="mt-4 h-4 w-2/3 animate-pulse rounded-full bg-[#f0ebe4]" />
                <div className="mt-3 h-3 w-full animate-pulse rounded-full bg-[#f3eee8]" />
              </div>
            ))}
          </div>
          <span className="sr-only">Measuring your photo.</span>
        </div>
      )}

      {!checkLoading && checkError && (
        <div role="alert" className="mt-7 flex flex-col gap-4 rounded-[26px] border border-danger/15 bg-danger-soft p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3 text-sm text-danger">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{checkError}</p>
          </div>
          <button
            type="button"
            onClick={() => setCheckAttempt((value) => value + 1)}
            className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border border-danger/25 bg-white px-3.5 py-2 text-xs font-semibold text-danger transition hover:bg-white/70"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Try the check again
          </button>
        </div>
      )}

      {!checkLoading && precheck && (
        <>
          <div className="mt-7 grid gap-5 rounded-[26px] bg-ink p-6 text-white shadow-[0_30px_70px_-46px_rgba(28,26,23,0.9)] lg:grid-cols-[auto_1fr] lg:items-center lg:gap-8 lg:p-7">
            <div className="flex items-center gap-4">
              <div
                className="grid h-[92px] w-[92px] shrink-0 place-items-center rounded-full border-[7px] border-white/15"
                role="img"
                aria-label={`Frame readiness ${precheck.readiness} out of 100`}
              >
                <span className="font-display text-[40px] leading-none tracking-[-0.02em] text-white">
                  {precheck.readiness}
                </span>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/50">
                  Frame readiness
                </p>
                <p className="mt-1 font-display text-[28px] leading-[0.98] tracking-[-0.015em] text-white">
                  {precheck.readinessLabel}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-white/60">
                  <span>{precheck.counts.pass} passed</span>
                  <span>{precheck.counts.warn} to improve</span>
                  <span>{precheck.counts.fix} to fix</span>
                </div>
              </div>
            </div>
            <div>
              <p className="text-sm leading-relaxed text-white/75">{precheck.summary}</p>
              <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.08em] text-white/45">
                {precheck.image.width} × {precheck.image.height} px · {precheck.image.megapixels} MP ·{' '}
                {precheck.image.format} · {precheck.image.name}
              </p>
            </div>
          </div>

          <ul className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {precheck.checks.map((check) => {
              const meta = STATUS_META[check.status];
              return (
                <li
                  key={check.id}
                  className="flex flex-col rounded-[22px] border border-line bg-paper/35 p-5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold text-ink">{check.label}</h3>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] ${meta.badgeClass}`}
                    >
                      <meta.Icon className="h-3 w-3" />
                      {meta.label}
                    </span>
                  </div>
                  <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.08em] text-muted">{check.value}</p>
                  <p className="mt-1.5 text-sm font-medium leading-snug text-ink">{check.headline}</p>
                  <p className="mt-1.5 flex-1 text-xs leading-relaxed text-ink-soft">{check.detail}</p>
                  {check.tip && (
                    <p className="mt-3 flex items-start gap-2 rounded-xl bg-white p-3 text-xs leading-relaxed text-ink-soft">
                      <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                      <span>{check.tip}</span>
                    </p>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="mt-6 grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="rounded-[26px] border border-line bg-[#fbf9f6] p-5 sm:p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">Crop preview</p>
              <h3 className="mt-1.5 font-display text-[30px] leading-none tracking-[-0.02em] text-ink">
                How it fits a profile.
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                Illustrative centre crops. Many apps let you move the photo inside the frame after upload.
              </p>
              <div className="mt-5 grid grid-cols-3 gap-3">
                {CROPS.map((crop) => (
                  <figure key={crop.ratio}>
                    <div
                      className={`${crop.frameClass} overflow-hidden rounded-2xl border border-line bg-[#eee9e1]`}
                    >
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt={`${crop.label} centre crop preview`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="grid h-full w-full place-items-center text-[10px] text-muted">
                          No preview
                        </div>
                      )}
                    </div>
                    <figcaption className="mt-2 text-center">
                      <span className="block text-[11px] font-semibold text-ink">{crop.label}</span>
                      <span className="mt-0.5 block font-mono text-[10px] text-muted">{crop.ratio}</span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>

            <div className="rounded-[26px] border border-line bg-white p-5 sm:p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">Quick-fix preview</p>
              <h3 className="mt-1.5 font-display text-[30px] leading-none tracking-[-0.02em] text-ink">
                See a cleaner 4:5 version.
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                A technical correction, not a generative edit: centre crop to 4:5, gentle exposure and contrast
                correction when needed, and light sharpening for soft photos. It never changes your features.
              </p>

              {!quickFix && (
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={runQuickFix}
                    disabled={fixLoading}
                    className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-semibold text-white shadow-[0_16px_34px_-16px_rgba(229,88,62,0.95)] transition hover:bg-accent-dark disabled:cursor-not-allowed disabled:bg-[#e9e2d9] disabled:text-muted disabled:shadow-none"
                  >
                    {fixLoading ? (
                      <>
                        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                        Building preview
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4" />
                        Preview a quick fix
                      </>
                    )}
                  </button>
                  {fixError && (
                    <p role="alert" className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-danger">
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      {fixError}
                    </p>
                  )}
                </div>
              )}

              {quickFix && fixSrc && (
                <div className="mt-5 animate-rise">
                  <div className="grid grid-cols-2 gap-3">
                    <figure>
                      <div className="aspect-[4/5] overflow-hidden rounded-2xl border border-line bg-[#eee9e1]">
                        {previewUrl ? (
                          <img
                            src={previewUrl}
                            alt="Original photo, centre crop"
                            className="h-full w-full object-cover"
                          />
                        ) : null}
                      </div>
                      <figcaption className="mt-2 text-center text-[11px] font-medium text-muted">
                        Original · centre crop
                      </figcaption>
                    </figure>
                    <figure>
                      <div className="aspect-[4/5] overflow-hidden rounded-2xl border border-line bg-[#eee9e1]">
                        <img
                          src={fixSrc}
                          alt={`Quick-fix preview, ${quickFix.width} by ${quickFix.height} pixels`}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <figcaption className="mt-2 text-center text-[11px] font-medium text-accent-dark">
                        Quick-fix preview
                      </figcaption>
                    </figure>
                  </div>

                  <ul className="mt-4 space-y-1.5 text-xs leading-relaxed text-ink-soft">
                    {quickFix.changes.map((change) => (
                      <li key={change} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" />
                        {change}
                      </li>
                    ))}
                  </ul>

                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <a
                      href={fixSrc}
                      download={quickFix.filename}
                      className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-accent"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download 4:5 photo
                    </a>
                    <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted">
                      {quickFix.width} × {quickFix.height} px · JPG
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>

          <p className="mt-5 flex items-start gap-2 text-xs leading-relaxed text-muted">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sage" />
            The frame check and quick-fix preview run on the server in memory. Nothing is stored, and no AI provider is
            called for them.
          </p>
        </>
      )}
    </section>
  );
}

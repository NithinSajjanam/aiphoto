import { useRef, useState, type DragEvent } from 'react';
import { ArrowRight, ImagePlus, Images, ShieldCheck, X } from 'lucide-react';
import { useObjectUrl } from '../hooks/useObjectUrl';
import { formatFileSize, validatePhotoFile } from '../lib/validation';
import { ApiError, comparePhotos } from '../services/api';
import type { BatchResult } from '../types/analysis';
import { CompareResults } from './CompareResults';
import { CompareEmptyState, ErrorPanel } from './ReportStates';

type SlotIndex = 0 | 1 | 2;
type FileSlots = [File | null, File | null, File | null];
type ErrorSlots = [string | null, string | null, string | null];
type CompareStatus = 'editing' | 'analyzing' | 'done' | 'error';

interface CompareSlotProps {
  index: SlotIndex;
  file: File | null;
  disabled: boolean;
  failed: boolean;
  onSelect: (index: SlotIndex, file: File) => void;
  onClear: (index: SlotIndex) => void;
}

function CompareSlot({ index, file, disabled, failed, onSelect, onClear }: CompareSlotProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrl = useObjectUrl(file);
  const [dragActive, setDragActive] = useState(false);
  const inputId = `compare-photo-${index}`;

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!disabled) setDragActive(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);
    if (disabled) return;
    const dropped = event.dataTransfer.files?.[0];
    if (dropped) onSelect(index, dropped);
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`rounded-[24px] transition ${dragActive ? 'ring-2 ring-accent ring-offset-2 ring-offset-white' : ''}`}
    >
      {file && previewUrl ? (
        <div className="relative aspect-[4/5] overflow-hidden rounded-[24px] border border-line bg-[#eee9e1]">
          <img
            src={previewUrl}
            alt={`Photo ${index + 1} preview`}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-x-0 top-0 flex items-start justify-between p-3">
            <span className="rounded-full bg-ink/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-white backdrop-blur">
              Photo {index + 1}
            </span>
            {!disabled && (
              <button
                type="button"
                onClick={() => onClear(index)}
                aria-label={`Remove Photo ${index + 1}`}
                className="grid h-8 w-8 place-items-center rounded-full bg-white/90 text-ink shadow-sm backdrop-blur transition hover:bg-white hover:text-danger"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {!failed && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/70 to-transparent px-3 pb-3 pt-10">
              <p className="truncate text-xs font-medium text-white">{file.name}</p>
              <p className="mt-0.5 text-[10px] text-white/65">{formatFileSize(file.size)}</p>
            </div>
          )}

          {failed && (
            <div className="absolute inset-x-3 bottom-3 rounded-xl bg-danger px-3 py-2 text-xs font-medium leading-snug text-white shadow-lg">
              Could not analyze this photo
            </div>
          )}

          {disabled && (
            <div className="absolute inset-0 grid place-items-center bg-ink/45 backdrop-blur-[2px]">
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-[11px] font-semibold text-ink shadow-lg">
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-accent/25 border-t-accent" />
                Analyzing
              </span>
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => !disabled && inputRef.current?.click()}
          disabled={disabled}
          className={`flex aspect-[4/5] w-full flex-col items-center justify-center rounded-[24px] border-2 border-dashed px-4 py-6 text-center transition ${
            dragActive
              ? 'border-accent bg-accent-soft'
              : 'border-line bg-paper/55 hover:border-accent/45 hover:bg-accent-soft/40'
          }`}
        >
          <span className="font-mono text-[11px] font-medium text-accent">0{index + 1}</span>
          <span className="mt-5 grid h-12 w-12 place-items-center rounded-full border border-line bg-white text-ink-soft shadow-[0_10px_24px_-16px_rgba(28,26,23,0.5)]">
            <ImagePlus className="h-5 w-5" strokeWidth={1.7} />
          </span>
          <span className="mt-4 font-display text-[26px] leading-none text-ink">
            {dragActive ? 'Drop it here' : 'Add a photo'}
          </span>
          <span className="mt-2 text-xs text-muted">Drop here or click to choose</span>
        </button>
      )}

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        className="sr-only"
        aria-label={`Choose Photo ${index + 1}`}
        aria-hidden="true"
        tabIndex={-1}
        onChange={(event) => {
          const selected = event.target.files?.[0];
          event.target.value = '';
          if (selected) onSelect(index, selected);
        }}
      />
    </div>
  );
}

export function CompareWorkspace() {
  const [files, setFiles] = useState<FileSlots>([null, null, null]);
  const [slotErrors, setSlotErrors] = useState<ErrorSlots>([null, null, null]);
  const [status, setStatus] = useState<CompareStatus>('editing');
  const [result, setResult] = useState<BatchResult | null>(null);
  const [requestError, setRequestError] = useState<{ message: string; code: string } | null>(null);
  const runIdRef = useRef(0);

  const allReady = files[0] !== null && files[1] !== null && files[2] !== null;
  const fileCount = files.filter(Boolean).length;
  const analyzing = status === 'analyzing';

  const resetResult = () => {
    setResult(null);
    setRequestError(null);
    setStatus('editing');
  };

  const handleSelect = (index: SlotIndex, file: File) => {
    const validationError = validatePhotoFile(file);
    setSlotErrors((previous) => {
      const next: ErrorSlots = [...previous];
      next[index] = validationError;
      return next;
    });
    if (validationError) return;

    const next: FileSlots = [...files];
    next[index] = file;
    runIdRef.current += 1;
    setFiles(next);
    resetResult();
  };

  const handleClear = (index: SlotIndex) => {
    const next: FileSlots = [...files];
    next[index] = null;
    runIdRef.current += 1;
    setFiles(next);
    setSlotErrors((previous) => {
      const errors: ErrorSlots = [...previous];
      errors[index] = null;
      return errors;
    });
    resetResult();
  };

  const runComparison = async () => {
    if (!files[0] || !files[1] || !files[2]) return;
    const runId = runIdRef.current + 1;
    runIdRef.current = runId;
    setStatus('analyzing');
    setResult(null);
    setRequestError(null);

    try {
      const next = await comparePhotos([files[0], files[1], files[2]]);
      if (runId !== runIdRef.current) return;
      if (next.ranking.length === 0) {
        const failure = next.items.find((item) => !item.ok);
        setRequestError({
          code: failure && !failure.ok ? failure.error.code : 'analysis_failed',
          message:
            failure && !failure.ok
              ? failure.error.message
              : 'None of the three photos could be analyzed. Check the files and try again.',
        });
        setResult(null);
      } else {
        setResult(next);
      }
      setStatus('done');
    } catch (cause) {
      if (runId !== runIdRef.current) return;
      if (cause instanceof ApiError) {
        setRequestError({ message: cause.message, code: cause.code });
      } else {
        setRequestError({
          message: 'Something went wrong while comparing these photos. Please try again.',
          code: 'unknown_error',
        });
      }
      setStatus('error');
    }
  };

  const failedIndexes = new Set<number>();
  if (result && status === 'done') {
    for (const item of result.items) {
      if (!item.ok) failedIndexes.add(item.index);
    }
  }

  const showErrorPanel = requestError !== null && (status === 'error' || (status === 'done' && !result));
  const hasSlotErrors = slotErrors.some(Boolean);

  return (
    <div className="print-area rounded-[32px] border border-line bg-white p-6 shadow-[0_36px_90px_-56px_rgba(28,26,23,0.55)] sm:p-8 lg:p-10">
      <div className="no-print">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
              Bonus · Three-photo ranking
            </p>
            <h2 className="mt-2.5 max-w-[15ch] font-display text-[clamp(2.6rem,4.8vw,4.1rem)] leading-[0.93] tracking-[-0.028em] text-ink">
              Which photo should go first?
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-ink-soft">
            Add three photos of the same person, as given. Each is analyzed on its own, rated out of 10, then ordered by
            photo presentation.
          </p>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {([0, 1, 2] as const).map((index) => (
            <CompareSlot
              key={index}
              index={index}
              file={files[index]}
              disabled={analyzing}
              failed={failedIndexes.has(index)}
              onSelect={handleSelect}
              onClear={handleClear}
            />
          ))}
        </div>

        {hasSlotErrors && (
          <div role="alert" className="mt-4 rounded-2xl border border-danger/15 bg-danger-soft px-4 py-3 text-sm text-danger">
            {slotErrors.map((message, index) =>
              message ? (
                <p key={index} className={index > 0 ? 'mt-1' : undefined}>
                  Photo {index + 1}: {message}
                </p>
              ) : null,
            )}
          </div>
        )}

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="flex items-start gap-2 text-xs leading-relaxed text-muted">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sage" />
              No face matching or identity claims. We compare photographic presentation only.
            </p>
            <p className="mt-1.5 text-xs text-muted">
              {fileCount === 0 ? 'No photos added yet.' : `${fileCount} of 3 photos added.`}
            </p>
          </div>

          <button
            type="button"
            onClick={runComparison}
            disabled={!allReady || analyzing}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-accent px-5 py-3.5 text-sm font-semibold text-white shadow-[0_16px_34px_-16px_rgba(229,88,62,0.95)] transition hover:bg-accent-dark disabled:cursor-not-allowed disabled:bg-[#e9e2d9] disabled:text-muted disabled:shadow-none"
          >
            {analyzing ? (
              <>
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                Comparing photos
              </>
            ) : (
              <>
                <Images className="h-4 w-4" />
                Compare 3 photos
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </div>

      {analyzing && (
        <div
          role="status"
          aria-live="polite"
          className="no-print mt-8 rounded-[24px] border border-line bg-paper/55 p-6"
        >
          <p className="text-sm font-semibold text-ink">Reading all three photos separately.</p>
          <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-muted">
            Each photo gets its own AI validation and scoring pass before the ranking is calculated. This can take a
            little longer than one photo.
          </p>
          <div className="mt-5 grid gap-4 md:grid-cols-3" aria-hidden="true">
            {[0, 1, 2].map((item) => (
              <div key={item} className="rounded-[22px] border border-line bg-white p-3">
                <div className="aspect-[4/3] animate-pulse rounded-2xl bg-[#f0ebe4]" />
                <div className="mt-4 h-4 w-2/3 animate-pulse rounded-full bg-[#f0ebe4]" />
                <div className="mt-2.5 h-3 w-full animate-pulse rounded-full bg-[#f3eee8]" />
              </div>
            ))}
          </div>
        </div>
      )}

      {showErrorPanel && requestError && (
        <div className="no-print mt-8 rounded-[24px] border border-line bg-paper/45 px-6 sm:px-8">
          <ErrorPanel message={requestError.message} code={requestError.code} onRetry={runComparison} entity="photos" />
        </div>
      )}

      {status === 'editing' && !result && !requestError && <CompareEmptyState />}

      {status === 'done' && result && (
        <CompareResults
          result={result}
          files={files}
          onRetry={runComparison}
          onDownload={() => window.print()}
        />
      )}
    </div>
  );
}

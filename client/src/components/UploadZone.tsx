import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { AlertCircle, ArrowUpRight, ImagePlus, RefreshCw, Trash2 } from 'lucide-react';
import { formatFileSize } from '../lib/validation';

interface UploadZoneProps {
  file: File | null;
  previewUrl: string | null;
  disabled?: boolean;
  error?: string | null;
  onSelectFile: (file: File) => void;
  onClear: () => void;
}

export function UploadZone({ file, previewUrl, disabled = false, error, onSelectFile, onClear }: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);

  const openPicker = () => {
    if (!disabled) inputRef.current?.click();
  };

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0];
    event.target.value = '';
    if (selected) onSelectFile(selected);
  };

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
    if (dropped) onSelectFile(dropped);
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="rounded-[24px]"
    >
      {file && previewUrl ? (
        <div>
          <div className="relative overflow-hidden rounded-[24px] border border-line bg-[#eee9e1]">
            <img
              src={previewUrl}
              alt="Selected profile photo preview"
              className="mx-auto max-h-[430px] min-h-[280px] w-full object-contain"
            />
            <span className="absolute left-3 top-3 rounded-full border border-white/60 bg-white/85 px-2.5 py-1 text-[11px] font-semibold text-ink shadow-sm backdrop-blur">
              Your photo
            </span>
            {disabled && (
              <div className="absolute inset-0 grid place-items-center bg-ink/45 backdrop-blur-[2px]">
                <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-semibold text-ink shadow-lg">
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-accent/25 border-t-accent" />
                  Analyzing photograph
                </span>
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{file.name}</p>
              <p className="mt-0.5 text-xs text-muted">
                {formatFileSize(file.size)} · {file.type.replace('image/', '').toUpperCase() || 'IMAGE'}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={openPicker}
                disabled={disabled}
                className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-2 text-xs font-semibold text-ink-soft transition hover:border-ink/20 hover:text-ink disabled:cursor-not-allowed disabled:opacity-45"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Replace
              </button>
              <button
                type="button"
                onClick={onClear}
                disabled={disabled}
                aria-label="Remove photo"
                className="grid h-8 w-8 place-items-center rounded-full border border-line bg-white text-muted transition hover:border-danger/20 hover:bg-danger-soft hover:text-danger disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={openPicker}
          disabled={disabled}
          aria-describedby="upload-hint"
          className={`group flex min-h-[340px] w-full flex-col items-center justify-center rounded-[24px] border-2 border-dashed px-6 py-10 text-center transition ${
            dragActive
              ? 'border-accent bg-accent-soft'
              : error
                ? 'border-danger/35 bg-danger-soft/40 hover:border-danger/60'
                : 'border-line bg-white/60 hover:border-accent/45 hover:bg-accent-soft/40'
          }`}
        >
          <span className="grid h-14 w-14 place-items-center rounded-2xl border border-line bg-white text-ink shadow-[0_12px_28px_-18px_rgba(28,26,23,0.5)] transition group-hover:-translate-y-0.5 group-hover:text-accent">
            <ImagePlus className="h-6 w-6" strokeWidth={1.7} />
          </span>
          <span className="mt-5 font-display text-[28px] leading-none text-ink">
            {dragActive ? 'Drop it right here' : 'Drop your photo here'}
          </span>
          <span id="upload-hint" className="mt-2 text-sm text-muted">
            or choose a file from your device
          </span>
          <span className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2.5 text-xs font-semibold text-white transition group-hover:bg-accent">
            Choose a photo
            <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
          <span className="mt-4 text-[11px] text-muted">JPG, PNG or WEBP · Maximum 10 MB</span>
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        className="sr-only"
        aria-label="Choose a profile photo"
        aria-hidden="true"
        tabIndex={-1}
        onChange={handleChange}
      />

      {error && (
        <p role="alert" className="mt-3 flex items-start gap-2 text-sm text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

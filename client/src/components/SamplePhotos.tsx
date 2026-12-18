import { useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { SAMPLE_PHOTOS, loadSampleFile, type SamplePhoto } from '../lib/samples';

interface SamplePhotosProps {
  disabled?: boolean;
  onSelectFile: (file: File) => void;
}

export function SamplePhotos({ disabled = false, onSelectFile }: SamplePhotosProps) {
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const chooseSample = async (sample: SamplePhoto) => {
    if (disabled || loadingId) return;
    setLoadingId(sample.id);
    setError(null);
    try {
      const file = await loadSampleFile(sample);
      onSelectFile(file);
    } catch {
      setError('That sample photo could not be loaded. Try again, or choose your own photo.');
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="mt-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-muted">Or try a sample photo</p>
        <span className="text-[10px] text-muted">AI-generated people</span>
      </div>

      <div className="mt-2.5 grid grid-cols-3 gap-2.5">
        {SAMPLE_PHOTOS.map((sample) => {
          const loading = loadingId === sample.id;
          return (
            <button
              key={sample.id}
              type="button"
              onClick={() => chooseSample(sample)}
              disabled={disabled || loadingId !== null}
              aria-label={`Use sample photo: ${sample.label}. ${sample.note}`}
              className="group overflow-hidden rounded-[18px] border border-line bg-white text-left shadow-[0_14px_30px_-24px_rgba(28,26,23,0.55)] transition hover:-translate-y-0.5 hover:border-accent/45 hover:shadow-[0_18px_34px_-22px_rgba(28,26,23,0.55)] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              <span className="relative block aspect-[4/5] overflow-hidden bg-[#eee9e1]">
                <img
                  src={sample.src}
                  alt={sample.alt}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                />
                <span className="absolute left-1.5 top-1.5 rounded-full bg-white/85 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-[0.08em] text-ink-soft backdrop-blur">
                  Sample
                </span>
                {loading && (
                  <span className="absolute inset-0 grid place-items-center bg-ink/45">
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/35 border-t-white" />
                  </span>
                )}
              </span>
              <span className="block px-2.5 pb-2.5 pt-2">
                <span className="block truncate text-[11px] font-semibold text-ink">{sample.label}</span>
                <span className="mt-0.5 block truncate text-[10px] text-muted">{sample.note}</span>
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="mt-2 text-xs leading-relaxed text-danger">
          {error}
        </p>
      )}

      <p className="mt-2.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
        <ImagePlus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" />
        Synthetic images for trying the tool. They are not real people and nothing is stored.
      </p>
    </div>
  );
}

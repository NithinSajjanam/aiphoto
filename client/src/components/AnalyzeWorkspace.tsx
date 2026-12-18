import { useRef, useState } from 'react';
import { ArrowRight, Lock, Sparkles } from 'lucide-react';
import { useObjectUrl } from '../hooks/useObjectUrl';
import { validatePhotoFile } from '../lib/validation';
import { ApiError, analyzePhoto } from '../services/api';
import type { PhotoAnalysis } from '../types/analysis';
import { FrameLab } from './FrameLab';
import { Insights } from './Insights';
import { SamplePhotos } from './SamplePhotos';
import { ErrorPanel, IdleReport, LoadingReport, ReadyReport } from './ReportStates';
import { ScoreBreakdown } from './ScoreBreakdown';
import { ScoreCard } from './ScoreCard';
import { UploadZone } from './UploadZone';

type AnalyzeStatus = 'idle' | 'ready' | 'analyzing' | 'done' | 'error';

export function AnalyzeWorkspace() {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<AnalyzeStatus>('idle');
  const [analysis, setAnalysis] = useState<PhotoAnalysis | null>(null);
  const [error, setError] = useState<{ message: string; code: string } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const runIdRef = useRef(0);
  const previewUrl = useObjectUrl(file);

  const handleSelectFile = (nextFile: File) => {
    const validationError = validatePhotoFile(nextFile);
    if (validationError) {
      setFileError(validationError);
      return;
    }
    setFileError(null);
    setError(null);
    setAnalysis(null);
    runIdRef.current += 1;
    setFile(nextFile);
    setStatus('ready');
  };

  const clearFile = () => {
    runIdRef.current += 1;
    setFile(null);
    setAnalysis(null);
    setError(null);
    setFileError(null);
    setStatus('idle');
  };

  const runAnalysis = async () => {
    if (!file) return;
    const runId = runIdRef.current + 1;
    runIdRef.current = runId;
    setStatus('analyzing');
    setError(null);

    try {
      const result = await analyzePhoto(file);
      if (runId !== runIdRef.current) return;
      setAnalysis(result);
      setStatus('done');
    } catch (cause) {
      if (runId !== runIdRef.current) return;
      if (cause instanceof ApiError) {
        setError({ message: cause.message, code: cause.code });
      } else {
        setError({
          message: 'Something went wrong while analyzing this photo. Please try again.',
          code: 'unknown_error',
        });
      }
      setStatus('error');
    }
  };

  const showReport = status === 'done' && analysis !== null;

  return (
    <div>
      <div className="print-area overflow-hidden rounded-[32px] border border-line bg-white shadow-[0_36px_90px_-56px_rgba(28,26,23,0.55)]">
        <div className="grid print:block lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)]">
          <section className="no-print border-b border-line bg-[#fbf9f6] p-6 sm:p-8 lg:border-b-0 lg:border-r">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.17em] text-muted">
              Step 01 · Your photo
            </p>
            <h2 className="mt-2.5 font-display text-[32px] leading-none tracking-[-0.02em] text-ink">
              Choose a photo to review
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-soft">
              A clear solo photo works best. You can also try one you are unsure about.
            </p>

            <div className="mt-6">
              <UploadZone
                file={file}
                previewUrl={previewUrl}
                disabled={status === 'analyzing'}
                error={fileError}
                onSelectFile={handleSelectFile}
                onClear={clearFile}
              />
            </div>

            {!file && <SamplePhotos disabled={status === 'analyzing'} onSelectFile={handleSelectFile} />}

            {status === 'ready' && file && (
              <button
                type="button"
                onClick={runAnalysis}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent px-5 py-3.5 text-sm font-semibold text-white shadow-[0_16px_34px_-16px_rgba(229,88,62,0.95)] transition hover:bg-accent-dark"
              >
                <Sparkles className="h-4 w-4" />
                Analyze photo
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            {status === 'done' && (
              <p className="mt-4 flex items-center gap-1.5 text-[11px] text-muted">
                <Lock className="h-3.5 w-3.5" />
                Processed in memory. Not stored or shared beyond your AI provider.
              </p>
            )}
          </section>

          <section className="p-6 sm:p-8 lg:p-10" aria-live="polite">
            {status === 'analyzing' && <LoadingReport />}
            {status === 'error' && error && (
              <ErrorPanel message={error.message} code={error.code} onRetry={runAnalysis} />
            )}
            {showReport && analysis && (
              <ScoreCard
                analysis={analysis}
                previewUrl={previewUrl}
                onDownload={() => window.print()}
                onNewPhoto={clearFile}
              />
            )}
            {status === 'ready' && file && <ReadyReport file={file} />}
            {status === 'idle' && <IdleReport />}
          </section>
        </div>
      </div>

      {file && <FrameLab file={file} previewUrl={previewUrl} />}

      {showReport && analysis && (
        <>
          <div className="print-area mt-10">
            <ScoreBreakdown analysis={analysis} />
          </div>
          <div className="print-area mt-8">
            <Insights analysis={analysis} />
          </div>
        </>
      )}
    </div>
  );
}

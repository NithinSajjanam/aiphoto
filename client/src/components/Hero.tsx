export function Hero() {
  return (
    <section id="top" className="no-print relative">
      <div className="mx-auto max-w-7xl px-5 pb-10 pt-12 sm:px-8 sm:pt-16 lg:pb-14 lg:pt-20">
        <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:gap-12">
          <div>
            <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.22em] text-ink-soft">
              <span className="h-px w-8 bg-accent" />
              AI photo coach for DatePe
            </p>
            <h1 className="mt-5 font-display text-[clamp(3.35rem,8.4vw,7rem)] leading-[0.88] tracking-[-0.035em] text-ink">
              Your best photo
              <br className="hidden sm:block" /> starts with <span className="italic text-accent">clarity.</span>
            </h1>
          </div>

          <div className="lg:pb-1">
            <p className="max-w-md text-[17px] leading-relaxed text-ink-soft">
              Upload one photo. Get a clear score for how it presents, the reasons behind it, and the changes that
              will help most.
            </p>
            <div className="mt-5 flex flex-wrap gap-2 text-[12px] font-medium text-ink-soft">
              <span className="rounded-full border border-line bg-white/65 px-3 py-1.5">8 photo signals</span>
              <span className="rounded-full border border-line bg-white/65 px-3 py-1.5">Instant frame check</span>
              <span className="rounded-full border border-line bg-white/65 px-3 py-1.5">Quick-fix preview</span>
              <span className="rounded-full border border-line bg-white/65 px-3 py-1.5">3-photo ranking</span>
              <span className="rounded-full border border-line bg-white/65 px-3 py-1.5">0 identity guesses</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

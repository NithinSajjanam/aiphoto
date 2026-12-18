import { CheckCircle2, ExternalLink, Quote, ShieldCheck, Sparkles } from 'lucide-react';
import type { FactorDefinition } from '../types/analysis';

interface MethodologyProps {
  factors: FactorDefinition[];
}

const RESEARCH = [
  {
    number: '01',
    title: 'Putting Your Best Face Forward: The Accuracy of Online Dating Photographs',
    authors: 'Hancock & Toma · Journal of Communication, 2009',
    takeaway:
      'Online dating photographs can differ from how someone looks in person. This supports judging natural presentation, and never treating one photo as proof of who someone is.',
    href: 'https://doi.org/10.1111/j.1460-2466.2009.01420.x',
  },
  {
    number: '02',
    title: 'What People Look at in Multimodal Online Dating Profiles',
    authors: 'van der Zanden et al. · Communication Research, 2022',
    takeaway:
      'Eye-tracking data showed that profile pictures attract initial attention, and pictures and text both shape impressions. This supports weighting clarity, framing and visible engagement.',
    href: 'https://doi.org/10.1177/0093650221995316',
  },
  {
    number: '03',
    title: 'Choosing face: The curse of self in profile image selection',
    authors: 'White, Sutherland & Burton · Cognitive Research, 2017',
    takeaway:
      'People tend to choose less flattering profile photos for themselves than strangers choose for them. This supports a practical selection coach, not just an automated score.',
    href: 'https://doi.org/10.1186/s41235-017-0058-3',
  },
];

const VERDICT_RULES = [
  {
    label: 'Suitable',
    tone: 'bg-sage',
    rule: '7.5+ / 10, with face visibility 6.5+ and image quality 7+.',
  },
  {
    label: 'Suitable with improvements',
    tone: 'bg-amber',
    rule: '5.5+ / 10, with face visibility 4.5+ and image quality 4+. Usable, but fixes would help.',
  },
  {
    label: 'Not recommended',
    tone: 'bg-danger',
    rule: 'Below those checks, or rules such as an unclear main subject lower the verdict.',
  },
];

export function Methodology({ factors }: MethodologyProps) {
  const totalWeight = factors.reduce((sum, factor) => sum + factor.weight, 0);

  return (
    <section
      id="methodology"
      aria-labelledby="method-title"
      className="no-print mx-auto mt-24 max-w-7xl px-5 pb-24 sm:px-8"
    >
      <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start lg:gap-10">
        <div className="lg:sticky lg:top-28">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">The method</p>
          <h2
            id="method-title"
            className="mt-3 font-display text-[clamp(2.8rem,5.4vw,4.7rem)] leading-[0.9] tracking-[-0.03em] text-ink"
          >
            A score you can <span className="italic text-accent">question.</span>
          </h2>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-ink-soft">
            The AI describes what it sees. It does not choose the rating. Its observations pass a strict schema, then a
            fixed scoring engine applies the weights, caps and verdict rules.
          </p>

          <div className="mt-7 rounded-[28px] bg-ink p-6 text-white shadow-[0_30px_70px_-45px_rgba(28,26,23,0.9)] sm:p-7">
            <Quote className="h-5 w-5 text-[#ffb39f]" />
            <h3 className="mt-4 font-display text-[34px] leading-[0.98] tracking-[-0.02em] text-white">
              We score the photograph, not the person.
            </h3>
            <ul className="mt-5 space-y-3 text-sm leading-relaxed text-white/70">
              {[
                'No attractiveness score. No rating of looks, body or “dateability”.',
                'No face recognition, no identity claims, no guesses about age, gender, race, skin tone, religion or background.',
                'Glasses, head coverings, hair and visible disability are never treated as defects.',
                'We never claim a photo is old, fake or edited in a specific way. We explain only visible uncertainty.',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#ffb39f]" />
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-6 flex items-start gap-2.5 border-t border-white/10 pt-5 text-xs leading-relaxed text-white/55">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#ffb39f]" />
              <p>
                AI finds and explains observable visual properties. Rules validate those observations, cap scores when
                the image gives objective evidence, and calculate the final rating and verdict.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-[30px] border border-line bg-white p-6 shadow-[0_30px_80px_-58px_rgba(28,26,23,0.55)] sm:p-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">The model</p>
              <h3 className="mt-2 font-display text-[36px] leading-none tracking-[-0.02em] text-ink">
                The 100-point score
              </h3>
            </div>
            <span className="rounded-full border border-line bg-paper px-3 py-1.5 font-mono text-[11px] text-ink-soft">
              {factors.length > 0 ? `${totalWeight} / 100 points` : 'Weights need the API'}
            </span>
          </div>

          {factors.length > 0 ? (
            <div className="mt-5 divide-y divide-line">
              {factors.map((factor, index) => (
                <div key={factor.id} className="grid grid-cols-[28px_minmax(0,1fr)_54px] items-start gap-3 py-3.5">
                  <span className="pt-0.5 font-mono text-[11px] text-muted">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">{factor.label}</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{factor.description}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-[26px] leading-none text-ink">
                      {factor.weight}
                      <span className="font-sans text-xs text-muted">%</span>
                    </p>
                    <div className="mt-2 ml-auto h-1 w-11 overflow-hidden rounded-full bg-[#f0ebe4]">
                      <div
                        className="h-full rounded-full bg-accent"
                        style={{ width: `${Math.min(100, factor.weight * 5)}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-5 rounded-2xl border border-line bg-paper/60 p-4 text-sm leading-relaxed text-ink-soft">
              The weights load from the API. Start the server and reload to see the current scoring model.
            </p>
          )}

          <div className="mt-6 rounded-2xl bg-paper/70 p-4 font-mono text-[11px] leading-relaxed text-ink-soft sm:p-5">
            weighted score = sum of (factor score × factor weight ÷ 10)
            <br />
            photo presentation rating = weighted score ÷ 10
          </div>

          <p className="mt-4 text-xs leading-relaxed text-muted">
            The instant frame check is separate from this score. It measures five objective properties of the file
            (resolution, exposure, contrast, detail and shape), needs no AI key and never changes the rating. The
            quick-fix preview is a plain technical crop and light correction, not a generative edit.
          </p>

          <div className="mt-7 border-t border-line pt-6">
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">Verdict rules</h4>
            <ul className="mt-4 space-y-4">
              {VERDICT_RULES.map((rule) => (
                <li key={rule.label} className="flex items-start gap-3">
                  <span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${rule.tone}`} />
                  <div>
                    <p className="text-sm font-semibold text-ink">{rule.label}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">{rule.rule}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-5 text-xs leading-relaxed text-muted">
              A high score alone is not enough. For example, a 400 px image can score well on light and framing, yet
              its capped image quality makes it unsuitable as a primary photo.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-16">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">Research notes</p>
            <h2 className="mt-2 font-display text-[clamp(2.2rem,4vw,3.3rem)] leading-[0.96] tracking-[-0.025em] text-ink">
              What shaped the signals.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-ink-soft">
            These studies inform which observable factors matter. They do not prove that these exact weights are
            correct.
          </p>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          {RESEARCH.map((paper) => (
            <article
              key={paper.number}
              className="flex flex-col rounded-[26px] border border-line bg-white p-6 shadow-[0_24px_60px_-52px_rgba(28,26,23,0.5)]"
            >
              <span className="font-mono text-[11px] font-medium text-accent">{paper.number}</span>
              <h3 className="mt-4 font-display text-[27px] leading-[1.05] tracking-[-0.015em] text-ink">
                {paper.title}
              </h3>
              <p className="mt-3 text-[11px] font-medium leading-relaxed text-muted">{paper.authors}</p>
              <p className="mt-4 flex-1 text-sm leading-relaxed text-ink-soft">{paper.takeaway}</p>
              <a
                href={paper.href}
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-accent-dark underline decoration-accent/30 underline-offset-4 transition hover:decoration-accent"
              >
                Read the paper
                <ExternalLink className="h-4 w-4" />
              </a>
            </article>
          ))}
        </div>

        <div className="mt-5 flex items-start gap-3 rounded-[22px] border border-line bg-white/60 px-5 py-4 text-xs leading-relaxed text-muted">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sage" />
          <p>
            <strong className="font-semibold text-ink-soft">A necessary distinction: </strong>
            the research supports the choice of observable factors. The eight weights are our proposed engineering
            heuristic. They should be tested and calibrated with human-reviewed examples before any real-world use.
          </p>
        </div>
      </div>
    </section>
  );
}

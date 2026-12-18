# DatePe AI Photo Coach

An explainable dating profile photo analyzer for the DatePe Frontend Engineer assignment.

Upload one photo to get a **photo presentation score out of 10**, a clear **suitability verdict**, the **reasons** behind it, and **practical steps** to improve it. Upload three photos to rate each one separately and rank them (bonus).

An instant **Frame Lab** works without an AI key: five objective measurements of the file, crop previews for 1:1, 4:5 and 3:4, and a downloadable quick-fix preview.

> We rate the photograph, not the person. No face recognition. No identity claims. No stored photos.

![DatePe Photo Coach home page](docs/screenshots/home.png)

## Quick start

Requires Node.js 22 or newer. Tested on Node 24.

```bash
npm install
cp .env.example .env
# Open .env and add GEMINI_API_KEY (or OPENAI_API_KEY / NVIDIA_API_KEY)
npm run dev
```

- Web app: http://localhost:3000
- API: http://localhost:8787
- Health check: http://localhost:8787/api/health

The app works without a key for the Frame Lab (instant checks, crop previews and quick-fix preview) and for layout and error states, but **live AI analysis needs a key**. If no key is found, the API returns a clear `ai_not_configured` error when someone starts a live analysis. The Frame Lab and the other no-key tools stay available. No AI result is ever faked.

### Environment

| Variable | Default | Notes |
| --- | --- | --- |
| `PORT` | `8787` | Express server port |
| `AI_PROVIDER` | `auto` | `auto`, `gemini`, `openai` or `nvidia` |
| `GEMINI_API_KEY` | empty | Used first in `auto` mode |
| `GEMINI_MODEL` | `gemini-3.5-flash` | Any vision-capable Gemini model |
| `OPENAI_API_KEY` | empty | Used in `auto` mode when no Gemini key exists |
| `OPENAI_MODEL` | `gpt-4o-mini` | Any vision-capable OpenAI chat model |
| `NVIDIA_API_KEY` | empty | Used in `auto` mode when no Gemini or OpenAI key exists |
| `NVIDIA_MODEL` | `nvidia/nemotron-nano-12b-v2-vl` | Any vision-capable model on NVIDIA hosted NIM |

Keys stay on the server and are never returned by an endpoint or written to logs. Do not commit `.env`.

### Production-style run

```bash
npm run build
npm start
```

This serves the built React app and the API from the same Express process on port `8787`.

## What it does

### Instant Frame Lab (no AI key needed)

- As soon as a photo is chosen, five objective checks run on the server: **resolution, exposure, contrast, detail and framing**. They measure the file with Sharp. No AI is called.
- **Frame readiness** (0–100) is a transparent count: each warning costs 8 points and each issue costs 20. It is a technical pre-check, separate from the AI score, and never changes the rating.
- Three centre-crop previews show how the photo fits **1:1, 4:5 and 3:4** frames.
- **Preview a quick fix** builds a 1080 × 1350 (4:5) JPEG in memory: centre crop, plus gentle exposure, contrast and sharpening corrections only when measured values need them. It is a plain technical edit, not a generative edit, and never changes features. The result can be downloaded.
- **Three sample photo cards** in the upload area let anyone try the tool without a personal photo. They are AI-generated images of fictional people, stored as static files in `client/public/samples/`.

![Instant frame check with crop previews and quick-fix preview](docs/screenshots/frame-lab-preview.png)

*Frame Lab preview using the synthetic `test-assets/flow-test.jpg` upload-flow fixture, not a real person.*

### Single photo

1. Drag and drop, or choose a JPG, PNG or WEBP photo (maximum 10 MB).
2. The server checks the real file signature, decodes the image, strips EXIF metadata, auto-orients it, converts it to a safe JPEG working copy, and measures simple image properties.
3. A vision model returns structured observations for eight photographic factors. It does **not** return the final score.
4. A strict schema accepts only the expected fields, all eight factors and valid score ranges. Invalid output gets one repair attempt, then a friendly error.
5. The deterministic scoring engine applies objective caps, calculates the weighted score and rating, sets the verdict, and records every correction.
6. The report shows the score, verdict, evidence for each factor, strengths, weaknesses, top three improvements, limitations and fairness notes.
7. **Save report as PDF** opens the browser print view. Choose “Save as PDF”.

### Three-photo comparison (bonus)

- Add three photos of the same person, as given. No face matching is used.
- Each photo gets its own full analysis, rating and verdict.
- The server sorts the finished reports, explains the gaps, and handles ties.
- If one photo fails, the other two are still ranked and the failed slot shows the reason.

![Report layout with test fixture data](docs/screenshots/report-layout-preview.png)

*Layout preview only: the screenshots marked “layout preview” use test fixture data, not a live AI analysis.*

## Scoring at a glance

Each factor is scored by the vision model from 0 to 10. The engine applies the weights:

| Factor | Weight | What it looks at |
| --- | ---: | --- |
| Face visibility & clarity | 20 | Can the face and its main features be seen clearly? |
| Lighting & exposure | 15 | Even light, detail in the face, harsh shadows, blowouts |
| Composition & framing | 15 | Placement, crop, headroom, aspect ratio, visual focus |
| Expression & engagement | 15 | Observable cues: natural smile, relaxed face, eye direction |
| Background & distractions | 10 | Clutter, competing people, bright patches |
| Natural presentation | 10 | Visible filters or retouching; never claims a photo is old or fake |
| Image quality & resolution | 10 | Sharpness, resolution, blur type, compression |
| Pose & orientation | 5 | Posture, stiffness, camera angle, orientation |
| **Total** | **100** | |

```text
weighted score = sum(factor score × factor weight ÷ 10)
rating out of 10 = weighted score ÷ 10, rounded to one decimal
```

The verdict is separate from the score:

- **Suitable**: 7.5+ / 10, face visibility 6.5+, image quality 7+.
- **Suitable with improvements**: 5.5+ / 10, face visibility 4.5+, image quality 4+.
- **Not recommended**: below those checks, or rules such as an unclear main subject lower the verdict.

Rule caps can lower an AI score when objective evidence disagrees (for example, a short side under 480 px caps image quality at 3). Context guards can lower the verdict for an unclear group photo, a partly obscured face, likely heavy filtering, or a lower holistic verdict from the model. Safety concerns are flagged for human review, not turned into an invented policy decision.

Full details, worked examples and research caveats: [docs/scoring-methodology.md](docs/scoring-methodology.md).

## Architecture

```text
React + Vite client
        │  multipart photo(s)
        ▼
Express API ──► sharp: validate, strip EXIF, orient, resize, measure
        │
        ▼
Provider-neutral vision adapter (Gemini, OpenAI or NVIDIA NIM)
        │  structured observations as JSON
        ▼
Zod strict validation ──► one retry if invalid
        │
        ▼
Deterministic scoring engine
  weighted points → rating → caps → verdict → priorities → report
        │
        ├── single report JSON
        └── batch: independent reports → ranking + tie handling
```

- **Client**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide icons.
- **Server**: Node.js, Express 5, TypeScript, Zod 4, Sharp, file-type, Multer.
- **AI**: Direct REST calls behind `VisionProvider`. Gemini, OpenAI and NVIDIA hosted NIM are supported. No vendor SDK is required.
- **NVIDIA NIM**: OpenAI-compatible chat completions at `integrate.api.nvidia.com/v1/chat/completions` with `Authorization: Bearer NVIDIA_API_KEY` and a base64 `image_url` data URL. Hosted NVIDIA models do not reliably enforce JSON mode, so the adapter does not send `response_format`; the task prompt asks for JSON only and the same strict schema, validation and one-retry repair apply.
- **Tests**: Vitest, Supertest, React Testing Library.
- **No database, login or file storage.** Everything is stateless and in memory.

More detail: [docs/architecture.md](docs/architecture.md).

### API

| Method | Path | Body | Result |
| --- | --- | --- | --- |
| `GET` | `/api/health` | — | Health, AI setup state, weights |
| `POST` | `/api/precheck` | `multipart/form-data`, field `photo` | `{ precheck }` (no AI key needed) |
| `POST` | `/api/quick-fix` | `multipart/form-data`, field `photo` | `{ preview }` with base64 JPEG (no AI key needed) |
| `POST` | `/api/analyze` | `multipart/form-data`, field `photo` | `{ analysis }` |
| `POST` | `/api/analyze/batch` | `multipart/form-data`, field `photos` × 3 | `{ items, ranking, summary }` |

Errors use one shape:

```json
{ "error": { "code": "unsupported_format", "message": "Use a JPG, PNG or WEBP photo." } }
```

Common codes: `unsupported_format` (415), `corrupted_image` (422), `image_too_small` (422), `file_too_large` (413), `photo_required` (400), `three_photos_required` (400), `ai_not_configured` (503), `ai_busy` (503), `ai_invalid_response` (502), `ai_timeout` (504).

### Project layout

```text
client/src/
  components/       Upload, frame lab, report, breakdown, comparison, methodology
  hooks/            Local preview URL helper
  lib/              Formatting and client-side file checks
  services/api.ts   Typed fetch wrapper
  types/            Shared response types

server/src/
  ai/               Provider adapter, Gemini, OpenAI and NVIDIA NIM implementations
  data/factors.ts   Weights and factor descriptions (single source of truth)
  prompts/          Vision-model system and user prompts
  schemas/          Strict AI response schema and JSON extraction
  services/         Image preparation, frame check, quick fix, vision retry, scoring, comparison
  middleware/       Friendly error responses
  __tests__/        Scoring, schema, ranking, adapter and API tests

docs/               Architecture, scoring, tests, research, interview and submission guides
test-assets/        A synthetic image for upload-flow testing; not for live quality scoring
client/public/samples/  Three AI-generated sample photos shown in the upload cards
```

## Privacy and fairness

- Uploads are processed in memory and are never written to disk or a database. The frame check and quick-fix preview also run in memory and call no AI provider.
- The server strips EXIF metadata (including location data), auto-orients the photo, flattens transparency, and resizes the working copy to fit within 1400 px before sending it to the AI provider.
- The processed image is sent to the configured AI provider. That provider’s data policy applies to its copy. For a real product, add a signed data-processing agreement and a retention policy.
- No face recognition, identity matching, or inference of protected traits.
- Head coverings, glasses, hair and visible disability are never treated as defects. The prompts explain visibility limits only.
- `safetyFlags` are review prompts, not moderation verdicts.
- The AI never sets the final rating. The deterministic engine owns the score, caps, thresholds and verdict.

## Tests and checks

```bash
npm run typecheck   # server + client TypeScript checks
npm test            # 72 server tests + 6 client tests
npm run build       # client production build + server TypeScript build
npm audit           # 0 known vulnerabilities at the time of build
```

Automated coverage includes weighted scoring, rounding, objective caps, verdict thresholds, context guards, safety flags, schema rejection, retry behaviour, provider request shapes and error mapping for Gemini, OpenAI and NVIDIA, provider selection, batch partial failures, tie handling, frame check thresholds, quick-fix output shape, upload validation and client file checks. See [docs/test-cases.md](docs/test-cases.md).

The Frame Lab endpoints and browser flow were run live with the synthetic `test-assets/flow-test.jpg` fixture. **Live AI analysis was not run in the build environment because no provider key was available.** The provider adapters are covered with mocked network tests, and the result screens were reviewed with fixture data. Add a key and run a real photo before recording the demo or exporting the sample report.

## Submission deliverables

| Deliverable | Status |
| --- | --- |
| Working solution + bonus comparison | Built and tested |
| Sample PDF report | To export with **Save report as PDF** after adding a real AI key |
| 3–5 minute demo video | To record; shot list is in [docs/demo-and-submission.md](docs/demo-and-submission.md) |
| 1–2 page write-up | **You must write and type this yourself in your own words.** The assignment forbids AI-written final copy. Use the prompts in the submission guide. |

## Research sources

The factor choices are informed by these papers. The exact weights are our engineering heuristic, not a result proven by these studies.

1. Hancock, J. T., & Toma, C. L. (2009). *Putting Your Best Face Forward: The Accuracy of Online Dating Photographs.* Journal of Communication, 59(2), 367–386. <https://doi.org/10.1111/j.1460-2466.2009.01420.x>
2. van der Zanden, T., Mos, M. B. J., Schouten, A. P., & Krahmer, E. J. (2022). *What People Look at in Multimodal Online Dating Profiles: How Pictorial and Textual Cues Affect Impression Formation.* Communication Research, 49(6), 863–890. <https://doi.org/10.1177/0093650221995316>
3. White, D., Sutherland, C. A. M., & Burton, A. L. (2017). *Choosing face: The curse of self in profile image selection.* Cognitive Research: Principles and Implications, 2, 23. <https://doi.org/10.1186/s41235-017-0058-3>

## Guides

- [Scoring methodology](docs/scoring-methodology.md)
- [Architecture and decisions](docs/architecture.md)
- [Test cases and verification status](docs/test-cases.md)
- [Research notes](docs/research.md)
- [Interview preparation and live code changes](docs/interview-prep.md)
- [Demo recording, sample report and write-up guide](docs/demo-and-submission.md)

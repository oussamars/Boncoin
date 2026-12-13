# ADR-004: Shopping assistant, rule-based demo mode and Gemini behind the same catalogue tools

Status: accepted (2026-12-13). The project owner chose "demo mode first, then Gemini" and provided the key.

## Context
The brief asks for an assistant that answers from the catalogue only (family size, cheaper model, technical terms,
accessories, availability), in French and Darija, never inventing products, prices, stock or policies. The demo
must also work with no AI key, no network, and on a free API quota that Google can throttle at any time.

## Decision
- **Two modes behind one API** (`POST /api/assistant`, Zod, same-origin JSON only, rate limited):
  - *Mode démo* (`src/lib/assistant/demo.ts`): pure rules and catalogue reads, deterministic, labelled
    "sans intelligence artificielle". Used with no `GEMINI_API_KEY`, with `ASSISTANT_MODE=demo`, in tests, and as the fallback.
  - *Assistant IA* (`src/lib/assistant/gemini.ts`): Gemini through the REST `generateContent` endpoint with function
    calling. Google's docs now call this endpoint "legacy" but "fully supported"; the newer Interactions API stores
    conversations server-side by default, so the stateless, documented, verified `generateContent` is preferred.
    Called with `fetch` (no SDK dependency). Default model `gemini-3.5-flash-lite` (stable, function calling
    supported per its model page), overridable with `GEMINI_MODEL`.
- **The model only reaches data through read-only tools** (`src/lib/assistant/tools.ts`): search, product sheet,
  comparison, related products, household sizing. Inputs are validated with Zod. Prices are computed in code, and
  sizing comes from the table shared with the home page guide. Product descriptions are passed as data marked untrusted.
- **Answers are checked before display:** every turn must be a tool call and the last one is `reply`.
  - Product cards come only from tool results.
  - Every dirham amount in the text must be a price field returned by a tool, or a budget the shopper stated in words.
  - Anything else falls back to demo mode, with a note.
  - Bounded: 5 requests per answer (the last one may only reply), 6 tool runs per turn, one retry after a 503,
    a 15 s timeout, and its own rate limits (8 IA answers per minute per address, 30 per minute for the server).
- **Privacy:** questions are not stored. Analytics keep only the intent and the mode. With the AI on, the panel
  says the question is sent to Google; on the free tier Google may use it to improve its products (noted in `.env.example`).
- **Diagnosis in production** (added 2026-12-13, after the deployed site answered in demo mode: the running deployment read no key, and the
  Vercel-side cause (scope, redeploy or name) is confirmed with the diagnostic page):
  - each question logs one line: mode, key present (a boolean), `ASSISTANT_MODE`, whether Gemini was called, the outcome and
    the time. Never the question or the key;
  - `/admin/diagnostic` shows the same status and the deployment's commit and region, and can send one minimal test call to Gemini
    (`pingGemini`), which reports the HTTP status and Google's message;
  - a key made only of spaces counts as missing, and the key is trimmed before use.
- The mode shown in the panel is read at request time (`connection()` under `<Suspense>`), so the label and the
  privacy notice always match what the server does.

## Consequences
- With the free quota, a busy demo can fall back to demo mode: the answer stays correct and says so. A paid key
  removes this and keeps questions out of Google's training.
- The amount check only sees amounts written with a currency. Free text can still be wrong in other ways, such as a
  garbled sentence in Arabic, so the panel says answers can contain errors.
- E2E tests run in demo mode (deterministic, free). `tests/e2e/assistant-ia.spec.ts` is an opt-in live check
  (`ASSISTANT_MODE=ia`).

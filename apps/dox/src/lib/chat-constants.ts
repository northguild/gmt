import type { DoxToolName } from "./dox-tools";

/**
 * DOX-C2 (#138) — shared between the Worker (`worker/*`) and, from `DOX-C3a`
 * onward, the client. There is no model-selector UI yet, so "shared" only
 * has one consumer today; this is where that seam lives so UI and Worker
 * never drift once a second one exists.
 *
 * Values are starting points, not measured optima — same epistemic honesty
 * as DOX-C1's cache TTL. Retune with production traffic, not in advance.
 */

/**
 * Dox's brains, in preference order. `BRAINS[0]` is the default brain.
 *
 * Two free pools, and every brain draws on one of them:
 *
 * - **Workers AI** — one pool of `WORKERS_AI_DAILY_NEURONS` a day for the whole
 *   account, shared by every `workers-ai` brain. More brains here add no
 *   budget; they add somewhere to go when one model is out of capacity.
 * - **Gemini** — the free tier's allowance is per **model**
 *   (`GenerateRequestsPerDayPerProjectPerModel-FreeTier`), so each Gemini brain
 *   adds its own ~20 requests a day.
 *
 * Workers AI leads because it answers. Measured on 2026-10-27 with one short
 * request per model: every Workers AI brain below answered in under 2 s, while
 * the Gemini line-up was the reason Dox felt broken — the default
 * `gemini-3.8-flash` sent nothing at all for 60 s, twice; `gemini-3.7-flash`
 * and `gemini-flash-latest` answered 503 ("high demand"); the Pro and newest
 * preview models answered 429 with a free limit of 0. The Gemini brains kept
 * are the ones that answered 200 in that probe, fastest first among equals.
 *
 * Every entry stays self-pruning: a brain that answers 404/400 is marked
 * unavailable for the day, one that is out of quota is marked spent, and one
 * that does not start within `BRAIN_START_TIMEOUT_MS` is skipped for that
 * question (see worker/brains.ts). A stale entry degrades; it cannot hang Dox.
 *
 * `dailyLimit` feeds the UI badge ONLY. It never gates a request — the
 * provider's own refusal is the only real gate, so a wrong number misprints a
 * digit and nothing more.
 *
 * ## What is deliberately NOT in this list
 *
 * - **Gemini models that did not answer** on 2026-10-27: `gemini-3.8-flash`
 *   (no response), `gemini-3.7-flash` (503), `gemini-3.1-pro-preview` and
 *   `gemini-4-argon` (429, free limit 0), `gemma-4-31b-it` (500). Preview
 *   models that a newer stable model replaces (`gemini-3.1-flash-lite-preview`,
 *   `gemini-3-flash-preview`) and `gemini-3.1-flash-lite` (6 s to answer one
 *   line) were dropped with them.
 * - **The `-latest` aliases** (`gemini-flash-latest`,
 *   `gemini-flash-lite-latest`). They resolve to a model already here, and it
 *   is unknown whether the quota follows the alias or the target. A badge that
 *   claims 20 more a day and does not have them is worse than a shorter list.
 * - **Workers AI models the Free plan cannot run** (error 5035 "requires a paid
 *   plan"): `glm-5.3-flash`, `deepseek-v4.1-flash-1017`, `kimi-k2.6` and the
 *   rest of the paid catalogue.
 * - **Workers AI models that failed the probe through the Worker**:
 *   `llama-3.3-70b-instruct-fp8-fast` and `mistral-small-3.1-24b-instruct`
 *   arrive with every piece of text twice through `workers-ai-provider`, so
 *   each tool call is unreadable JSON and each sentence stutters;
 *   `gpt-oss-120b` called its widget but wrote no answer, once printed its raw
 *   channel markup, and cost ~410 Neurons a question.
 * - **Workers AI models too dear for the free pool**: `qwen3.8-27b` and
 *   `nemotron-3-120b-a12b` charge 4–5 times Gemma's input price, ~600 Neurons
 *   for a Dox prompt, or about 16 questions a day for the whole site.
 * - **Image, TTS, audio, embedding and robotics models.** Wrong shape.
 *
 * **Re-probe when either provider ships models.** This is one account's access
 * on one day; Gemini has withdrawn a model mid-story before.
 */
export const BRAINS = [
  // Workers AI — chosen by live probe through the Worker
  // (`scripts/eval-live.ts`; results in context/dox/built/tier-6-brains.md, "Brains and
  // budget"): widget calls, refusal of the absent question, link discipline,
  // time to first output and Neurons a question.
  //
  // `maxOutputTokens` is not optional here: Workers AI defaults `max_tokens`
  // to 256, which truncates a normal Dox answer mid-sentence.
  //
  // Both think before answering unless told not to, and the thinking is the
  // slow part — see `enableThinking`.
  {
    id: "cf-gemma-4-26b",
    label: "Gemma 4 26B",
    provider: "workers-ai",
    model: "@cf/google/gemma-4-26b-a4b-it",
    enableThinking: false,
    maxOutputTokens: 2048,
    dailyLimit: 15,
  },
  {
    id: "cf-glm-4.7-flash",
    label: "GLM 4.7 Flash",
    provider: "workers-ai",
    model: "@cf/zai-org/glm-4.7-flash",
    enableThinking: false,
    maxOutputTokens: 2048,
    dailyLimit: 20,
  },
  // Gemini — Flash-Lite first: in the probe through the Worker it answered
  // 5 questions of 5 correctly at 2.9 s mean, against 6–10 s for the full
  // Flash models. Then full Flash, newest first.
  {
    id: "gemini-3.5-flash-lite",
    label: "3.5 Flash-Lite",
    provider: "google",
    thinkingLevel: "low",
    dailyLimit: 20,
  },
  {
    id: "gemini-3.6-flash",
    label: "3.6 Flash",
    provider: "google",
    thinkingLevel: "low",
    dailyLimit: 20,
  },
  {
    id: "gemini-3.5-flash",
    label: "3.5 Flash",
    provider: "google",
    thinkingLevel: "low",
    dailyLimit: 20,
  },
] as const satisfies readonly Brain[];

/**
 * Where a brain runs.
 *
 * `google` needs `NORTHGUILD_GMT_GEMINI_API_KEY`; `workers-ai` needs the `AI`
 * binding in `wrangler.jsonc`. The Worker only offers brains whose provider is
 * configured, so a missing key or binding shrinks the list rather than failing
 * a request (see worker/index.ts).
 */
export type BrainProvider = "google" | "workers-ai";

/**
 * What the ledger and the UI need to know about each provider: what to call it,
 * and whose midnight its daily allowance refills at.
 *
 * - **Gemini** resets requests-per-day at midnight Pacific (Google's rate limit
 *   docs).
 * - **Workers AI** resets its 10,000-Neuron allocation at 00:00 UTC — see
 *   `WORKERS_AI_DAILY_NEURONS`.
 *
 * The single source for both clocks: `worker/usage.ts` buckets a brain's ledger
 * keys by this zone's day, `/api/brains` sends each provider's next midnight,
 * and the chat renders those instants in the reader's own zone.
 */
export const BRAIN_PROVIDERS: Readonly<
  Record<BrainProvider, { label: string; resetTimeZone: string }>
> = {
  google: { label: "Gemini", resetTimeZone: "America/Los_Angeles" },
  "workers-ai": { label: "Workers AI", resetTimeZone: "UTC" },
};

/**
 * How long one brain may take to start answering before the Worker gives up
 * on it for this question and asks the next. Not a mark in the ledger: a slow
 * start is today's weather, not a spent quota.
 *
 * Without it one silent model held the whole request — `gemini-3.8-flash` sent
 * nothing for 60 s on 2026-10-27, and the reader watched "Asking 3.8 Flash…"
 * until the chat's own stall timer gave up. Every Gemini brain kept here
 * answered a short request in under 3 s; Workers AI gets longer because its
 * models start more slowly under load. Each progress line restarts the
 * chat's own first-output timer (`FIRST_OUTPUT_TIMEOUT_MS`), so a walk past
 * several slow brains is not cut off on the client.
 */
export const BRAIN_START_TIMEOUT_MS: Readonly<Record<BrainProvider, number>> = {
  google: 15_000,
  "workers-ai": 20_000,
};

export interface Brain {
  id: string;
  label: string;
  provider: BrainProvider;
  /** The provider's own model id, when it differs from `id`. Workers AI ids
   * (`@cf/zai-org/glm-4.7-flash`) carry `@` and `/`, which make poor ledger
   * keys and menu values, so those brains get a short `id` and put the real
   * name here. Gemini ids are already usable as-is and leave this unset. */
  model?: string;
  /** Output cap passed to `streamText`. Unset means the provider's default. */
  maxOutputTokens?: number;
  /** Workers AI: whether a model that thinks before answering may do so,
   * sent as `chat_template_kwargs.enable_thinking`. Unset leaves the model's
   * default, which for Gemma 4 and GLM 4.7 is on.
   *
   * Thinking tokens are billed as output Neurons and come before the first
   * word the reader sees. Measured on 2026-10-27 with one short grounded
   * question: `false` answered in 1.6 s (Gemma) and 2.5 s (GLM) with about 60
   * output tokens; left on, the same question took 4–21 s and 430–600 tokens,
   * and often spent the whole cap thinking and answered nothing.
   * `reasoning_effort: null` and `"none"` did not switch it off for either
   * model, so this is the only setting that does. */
  enableThinking?: boolean;
  /** Gemini 3 thinking depth (`thinkingConfig.thinkingLevel`). Left unset,
   * Gemini 3 thinks dynamically over the whole prompt before its
   * first token. `"low"` is meant to cut that pause while keeping the tool call
   * and the grounded answer — the timing trace (`dox-timing`) shows whether it
   * does. A brain that stops calling its widget under `"low"` moves to
   * `"medium"`.
   * Ignored for Workers AI brains, which use `enableThinking`. */
  thinkingLevel?: "minimal" | "low" | "medium" | "high";
  /** Advisory only — used to render "N left", never to refuse a request. */
  dailyLimit: number;
}

/**
 * Workers AI's free allocation: **10,000 Neurons per day, per account**, reset
 * at 00:00 UTC. Verified against Cloudflare's pricing page on 2026-09-11.
 *
 * Two properties make this unlike Gemini's allowance, and both shape the code:
 *
 * - **It is one pool, not one per model.** Every `workers-ai` brain draws from
 *   the same 10,000, so an allocation-exhausted error on one means all of them
 *   are out — `worker/brains.ts` retires the whole provider at once rather than
 *   spending a doomed request per model to rediscover it.
 * - **It is metered in Neurons, which scale with tokens, not requests.** A Dox
 *   prompt is 29–36k input tokens a question, nearly all of it input: a
 *   `showGlobe` question measured 29,238 input tokens and 33 output tokens,
 *   267 Neurons on Gemma 4 26B, on 2026-11-18, and the largest live prompt is
 *   about a quarter bigger. That puts Gemma 4 26B at ~270–350 Neurons a
 *   question and GLM 4.7 Flash at ~160–200. Both `dailyLimit`s are a share of
 *   the one pool: 15 Gemma questions are 4,050–5,250 Neurons and 20 GLM
 *   questions are 3,200–4,000, so the two badges together are 7,250–9,250
 *   Neurons, at or under the 10,000 the pool holds, rather than each claiming
 *   all of it.
 *
 * On the Workers **Free** plan, exceeding this fails with an error — it cannot
 * bill. That is the property that keeps Dox 100% free, and it would stop being
 * true on the Workers Paid plan, where overage is charged per 1,000 Neurons.
 */
export const WORKERS_AI_DAILY_NEURONS = 10_000;

export type BrainId = (typeof BRAINS)[number]["id"];

/** The brain used when the reader has not picked one. */
export const DEFAULT_BRAIN_ID: BrainId = BRAINS[0].id;

export const BRAIN_IDS = BRAINS.map((brain) => brain.id) as [
  BrainId,
  ...BrainId[],
];

export function findBrain(id: string): Brain | undefined {
  return BRAINS.find((brain) => brain.id === id);
}

/**
 * What a single visitor may spend per UTC day (`VISITOR_CAP_TIME_ZONE`).
 *
 * Not a security boundary — it is keyed on a hashed IP, which a determined
 * person can change. It exists so one enthusiastic reader cannot drain a pool
 * that is shared by everybody, which on the free tier is a real and easy
 * accident rather than an attack.
 *
 * Sized against the shared pool rather than picked for feel. Three Gemini
 * brains at 20 requests each is ~60 per day for *everyone*; the Workers AI pool
 * adds ~35 more, at the ~270–350 Neurons a question Gemma 4 26B measured.
 * Against ~95 a cap of 5 lets roughly 19 readers get a full turn before the day
 * is spent. Left at 5 until real
 * traffic confirms that figure — a cap raised on a twenty-question probe is the
 * drift this comment warns about. Five questions is already more than a typical
 * reader asks of a documentation bot in one sitting.
 *
 * Recompute this whenever BRAINS changes — the two numbers drift apart silently
 * otherwise, and the cap is the only thing standing between one reader and
 * everybody else's day.
 *
 * Retune with real traffic — this is arithmetic against an unknown audience,
 * not a measured optimum.
 */
export const VISITOR_DAILY_MAX = 5;

export const MAX_MESSAGES = 40;
export const MAX_MESSAGE_LENGTH = 4000;

export const RATE_LIMIT_MAX = 20;
export const RATE_LIMIT_WINDOW_SECONDS = 60;

/** Silence allowed between chunks once an answer is streaming. */
export const IDLE_TIMEOUT_MS = 30_000;

/**
 * How long the chat waits for the *first* output, or for the next progress
 * line before it, before calling a request stalled. Longer than
 * `IDLE_TIMEOUT_MS` because no answer text can arrive yet: the Worker is still
 * walking the brains, and each one may take up to `BRAIN_START_TIMEOUT_MS`
 * to start and then think before its first token.
 */
export const FIRST_OUTPUT_TIMEOUT_MS = 90_000;

/**
 * Corpus scale, as shown to the reader on the empty chat screen.
 *
 * **Generated, not hand-typed** — `scripts/build-corpus-counts.ts` derives these
 * from the same builders that assemble the Worker's corpus, and `generate` runs
 * before `test`, `check` and `build`.
 *
 * They were hardcoded until 2026-09-11, because deriving them where they are
 * shown would drag the 536 KB generated corpus into the chat island's bundle
 * for the sake of three numbers. That trade was right; maintaining them by hand
 * was not. The guard test fired on three separate merges as the library grew —
 * 591/755, then 597/761, then 618/782 — each time demanding a manual edit that
 * no human judgement informed. Re-exported here so every consumer keeps one
 * import site, and the bundle still carries three integers rather than a corpus.
 *
 * `src/generated/` is gitignored, so these are rebuilt rather than committed —
 * there is no stale file to go out of date. `corpus-summary.test.ts` checks the
 * generated figures against a freshly built corpus, which guards the one seam
 * left: the generator discovers guides with `fs`, the corpus with Vite's glob.
 */
export {
  CORPUS_CHUNK_COUNT,
  CORPUS_FUNCTION_COUNT,
  CORPUS_GUIDE_COUNT,
  CORPUS_REFERENCE_COUNT,
} from "~/generated/corpus-counts";

import {
  CORPUS_CHUNK_COUNT as CHUNKS,
  CORPUS_FUNCTION_COUNT as FUNCTIONS,
  CORPUS_GUIDE_COUNT as GUIDES,
} from "~/generated/corpus-counts";

export const CORPUS_SUMMARY = `${FUNCTIONS} functions · ${GUIDES} guide sections · ${CHUNKS} chunks indexed`;

/**
 * The areas the example cards in the widget rail are grouped under, in display
 * order: the industry layers that have a tool, by the id and label the site's
 * industry declaration gives them (`industry-tags.ts`), so the heading carries
 * that industry's icon. Core holds the zones, DST, intervals and leap-second
 * starters. An industry with no tool (Workforce, Maritime) has no area.
 */
export const EXAMPLE_AREAS = [
  { id: "core", label: "Core" },
  { id: "transport", label: "Transport" },
  { id: "intermodal", label: "Intermodal" },
  { id: "gnss", label: "GNSS" },
  { id: "finance", label: "Finance" },
  { id: "healthcare", label: "Healthcare" },
  { id: "aviation", label: "Aviation" },
  { id: "rail", label: "Rail" },
  { id: "iot", label: "IoT" },
] as const;

type ExampleArea = (typeof EXAMPLE_AREAS)[number]["id"];

/**
 * The example cards in the widget rail.
 *
 * Two jobs, and the second one is why this is structured data rather than a
 * list of strings. They have to be **real questions the corpus answers** — a
 * suggestion that gets refused is worse than no suggestion at all — and they
 * are the only place a reader discovers that Dox can render live widgets at
 * all. A reader who never asks a widget-shaped question never learns the
 * panel exists.
 *
 * So there is one per enabled widget, and `chat-starters.test.ts` asserts that
 * mapping is total: adding a tool to `ENABLED_TOOL_NAMES` without giving it a
 * starter fails the suite. That is the same parity contract
 * `widget-registry.test.ts` enforces between the tools and the registry, for
 * the same reason — a widget nobody can discover may as well not ship.
 *
 * **The widget opens on the click, not on the model.** Tool choice belongs to
 * the model and nothing here can force a call, so a card used to show its
 * widget only if the model happened to call the tool — after the whole round
 * trip, and sometimes not at all. A card is the reader asking for that widget
 * by name, so `args` seeds it at once (`DoxChat` → `onWidget`) while the
 * question is still in flight. The model's own call, if one comes, replaces it
 * unless its arguments are the same. `args` must describe exactly what `text`
 * asks; `chat-starters.test.ts` runs each through its tool's schema and the
 * registry's `validate`. The texts are still phrased to match each tool's
 * `Call when` line (see `dox-tools.ts`), so the answer and the widget agree.
 */
export const CHAT_STARTERS: readonly {
  readonly text: string;
  readonly widget: DoxToolName;
  /** The rail group this card is listed under. */
  readonly area: ExampleArea;
  /** The tool input this question describes. Plain data, checked by test. */
  readonly args: Readonly<Record<string, unknown>>;
}[] = [
  {
    text: "Show me what time it is in Tokyo right now.",
    widget: "showGlobe",
    area: "core",
    args: { zone: "Asia/Tokyo" },
  },
  {
    text: "Show London, Sydney and Tokyo from 15 minutes before London springs forward on 29 March 2026.",
    widget: "showZonePlanner",
    area: "core",
    // London springs forward at 01:00 UTC on 29 March 2026, so 00:45 UTC is
    // 00:45 GMT there; dragging the slider forward crosses the change.
    args: {
      zones: ["Europe/London", "Australia/Sydney", "Asia/Tokyo"],
      time: "2026-03-29T00:45:00Z",
    },
  },
  {
    text: "Convert 2:30pm on 15 March 2024 in Sydney to Tokyo time.",
    widget: "showConverterBench",
    area: "core",
    // Sydney is on AEDT (+11:00) until 7 April 2024.
    args: {
      value: "2024-03-15T14:30:00+11:00[Australia/Sydney]",
      from: "Australia/Sydney",
      to: "Asia/Tokyo",
    },
  },
  {
    text: "Show me how a meeting from 9am to 11am overlaps one from 10am to noon on 15 March 2024 in London.",
    widget: "showIntervalVisualizer",
    area: "core",
    // London is on GMT (+00:00) until 31 March 2024.
    args: {
      aStart: "2024-03-15T09:00:00+00:00[Europe/London]",
      aEnd: "2024-03-15T11:00:00+00:00[Europe/London]",
      bStart: "2024-03-15T10:00:00+00:00[Europe/London]",
      bEnd: "2024-03-15T12:00:00+00:00[Europe/London]",
    },
  },
  {
    text: "What happens to 1:30am on 27 October 2024 in London?",
    widget: "showDstInspector",
    area: "core",
    // 27 October 2024 is London's fall-back day: 1:30am happens twice.
    args: { zone: "Europe/London", year: 2024, preset: "overlap" },
  },
  {
    text: "Show me every Kajeng Kliwon in this Pawukon cycle",
    widget: "showPawukonCycleMap",
    area: "core",
    args: { preset: "kajeng-kliwon" },
  },
  {
    text: "How often does Galungan fall in each year?",
    widget: "showGalunganAcrossTheYears",
    area: "core",
    args: { preset: "galungan" },
  },
  {
    text: "Name Galungan in all ten Balinese weeks",
    widget: "showTenWeeksSideBySide",
    area: "core",
    args: { preset: "galungan" },
  },
  {
    text: "When is the next Balinese birthday of a baby born at Galungan 2026?",
    widget: "showBalineseBirthday",
    area: "core",
    args: { preset: "galungan-2026" },
  },
  {
    text: "Which day does Pasa 1959 begin on by Asapon, Aboge and a crescent rule?",
    widget: "showJavaneseMonthStarts",
    area: "core",
    args: { preset: "both-ways" },
  },
  {
    text: "Which weton does each year of the Javanese windu of 1960 begin on?",
    widget: "showEightYearWindu",
    area: "core",
    args: { year: "1960" },
  },
  {
    text: "What is the Javanese weton of someone born on 17 August 1945?",
    widget: "showWetonWheel",
    area: "core",
    args: { preset: "friday-legi-1945" },
  },
  {
    text: "What is 1 Sura 1960 in the older Aboge count of the Javanese calendar?",
    widget: "showOneDayTwoKurup",
    area: "core",
    args: { preset: "new-year-2026" },
  },
  {
    text: "How many days is a container at a Johannesburg terminal from 23:00 on 15 June 2024 to 01:00 the next morning?",
    widget: "showDwellLedger",
    area: "transport",
    // Wall times, read in `zone` by the widget.
    args: {
      entry: "2024-06-15T23:00",
      exit: "2024-06-16T01:00",
      zone: "Africa/Johannesburg",
    },
  },
  {
    text: "Discharged in Johannesburg on Friday afternoon, three free days, out Tuesday morning: what is chargeable?",
    widget: "showFreeTimeLedger",
    area: "intermodal",
    // Friday 14 June 2024, 15:00 to Tuesday 18 June, 09:00, wall times in
    // `zone`. The question names no start-day or basis convention, so the
    // seed takes the widget's first preset's: the event day, calendar days.
    args: {
      clockStart: "2024-06-14T15:00",
      clockEnd: "2024-06-18T09:00",
      freeDays: 3,
      firstDay: "eventDay",
      basis: "calendar",
      chargeBasis: "calendar",
      zone: "Africa/Johannesburg",
    },
  },
  {
    text: "Import box discharged 14 June, gated out 20 June, empty back 27 June: where does detention start?",
    widget: "showDemurrageClock",
    area: "intermodal",
    // Midday UTC on 14, 20 and 27 June 2024: the question gives dates and no
    // clock time or zone, so the seed names no terminal zone and the widget
    // draws the days in UTC. "Import" is in the question, so the direction is
    // the reader's and not a guess; the question asks about detention.
    args: {
      events: [
        { type: "discharged", at: "2024-06-14T12:00:00Z" },
        { type: "gatedOut", at: "2024-06-20T12:00:00Z" },
        { type: "emptyReturned", at: "2024-06-27T12:00:00Z" },
      ],
      scope: "detention",
      direction: "import",
    },
  },
  {
    text: "Charges last accrued 1 March 2026, every window 30 days: is an invoice dated 1 April by the deadline?",
    widget: "showBillingDeadlines",
    area: "intermodal",
    // Names all three windows, so the model has no default to guess at.
    args: {
      anchorOn: "2026-03-01",
      invoiceIssuedOn: "2026-04-01",
      issueDays: 30,
      disputeDays: 30,
      resolutionDays: 30,
    },
  },
  {
    text: "Shipped on board at 01:00 UTC on 16 June 2024 in São Paulo: what date goes on the bill of lading?",
    widget: "showBlDateStamp",
    area: "intermodal",
    // The question names the event, the moment and São Paulo, so the seed names
    // all three and nothing else: no other calendar and no latest date.
    args: {
      value: "2024-06-16T01:00:00Z",
      event: "shippedOnBoard",
      timeZone: "America/Sao_Paulo",
    },
  },
  {
    text: "Shanghai 08:00 10 June 2024: ship 14 d 6 h to Los Angeles, 36 h handling, rail 52 h to Chicago. Time waiting?",
    widget: "showJourneySplit",
    area: "intermodal",
    // The question names the departure, the ship's 14 days 6 hours, the 36 hours
    // of handling and the 52 hours of rail, and the three places. It names no
    // scheduled sailing, so the ship leaves when the cargo is ready.
    args: {
      legs: [
        {
          departure: "2024-06-10T08:00:00+08:00[Asia/Shanghai]",
          duration: "P14DT6H",
          timeZone: "America/Los_Angeles",
          dwellAfter: "PT36H",
          mode: "ship",
        },
        { duration: "PT52H", timeZone: "America/Chicago", mode: "rail" },
      ],
    },
  },
  {
    text: "An EDIFACT DTM says 202406151430 with format code 203. What instant is that in Johannesburg?",
    widget: "showDtmDecoder",
    area: "intermodal",
    // The question names Johannesburg, so the seed names it and the widget shows
    // an instant. Format code 203 does not choose the zone.
    args: {
      input: "202406151430",
      format: "203",
      zone1: "Africa/Johannesburg",
    },
  },
  {
    text: "X12 date 20240615, time 1430, time code ET, read in New York: what instant is that?",
    widget: "showX12TimeReader",
    area: "intermodal",
    // The question names New York, so the seed names it and the widget shows an
    // instant. ET names a zone and states no offset; it does not choose this one.
    args: {
      date: "20240615",
      time: "1430",
      timeCode: "ET",
      zone: "America/New_York",
    },
  },
  {
    text: "An EPCIS event says eventTime 2024-06-15T23:30:00Z and offset +02:00. What local date is that?",
    widget: "showEpcisEventReader",
    area: "intermodal",
    // Both fields exactly as the question gave them. The offset is the
    // question's own; the widget never fills one in.
    args: {
      eventTime: "2024-06-15T23:30:00Z",
      eventTimeZoneOffset: "+02:00",
    },
  },
  {
    text: "A truck leaves Rome at 08:00 on 8 March 2024: 30 h to London, then 11 days by ship to Tokyo. ETA?",
    widget: "showDeliveryScheduler",
    area: "transport",
    // The question names no handling time, so there is no dwell.
    args: {
      legs: [
        {
          departure: "2024-03-08T08:00:00+01:00[Europe/Rome]",
          duration: "PT30H",
          timeZone: "Europe/London",
          mode: "truck",
        },
        { duration: "P11D", timeZone: "Asia/Tokyo", mode: "ship" },
      ],
    },
  },
  {
    text: "Barge leaves Duisburg 22:10, 30 March 2024, 15 h to Amsterdam, 45 min handling: does it make the 14:00 train?",
    widget: "showConnectionChecker",
    area: "transport",
    // Duisburg is on Europe/Berlin's clock. The night of 30-31 March 2024
    // springs forward, so the printed-clock check says made and
    // scheduleDelivery says missed.
    args: {
      inboundDeparture: "2024-03-30T22:10:00+01:00[Europe/Berlin]",
      inboundDuration: "PT15H",
      portZone: "Europe/Amsterdam",
      handlingMinutes: 45,
      onwardDeparture: "2024-03-31T14:00:00[Europe/Amsterdam]",
    },
  },
  {
    text: "A timetable prints 02:30 on 27 October 2024 in Berlin, a 1 h run to Amsterdam. Which instant is that?",
    widget: "showTimetableReader",
    area: "transport",
    args: {
      startTimeZone: "Europe/Berlin",
      departures: ["2024-10-27T02:30:00"],
      duration: "PT1H",
      timeZone: "Europe/Amsterdam",
    },
  },
  {
    text: "A border crossing in London runs 00:00 to 08:00 on 31 March 2024. How many hours really passed?",
    widget: "showCrossingClock",
    area: "transport",
    // Wall times, read in targetZone by the widget.
    args: {
      entry: "2024-03-31T00:00",
      exit: "2024-03-31T08:00",
      targetZone: "Europe/London",
    },
  },
  {
    text: "Sails Rotterdam 18:00 17 June 2024: gate-in 2 days before 17:00, docs 3 days before 12:00, weekend to Friday?",
    widget: "showCutoffStack",
    area: "transport",
    // Rotterdam is on Europe/Amsterdam's clock. 17 June 2024 is a Monday;
    // "weekend to Friday" is the preceding roll, which the question names
    // because there is no default.
    args: {
      anchor: "2024-06-17T18:00:00+02:00",
      timeZone: "Europe/Amsterdam",
      cutoffs: [
        { name: "gate-in", offset: "P2D", atLocalTime: "17:00" },
        { name: "documents", offset: "P3D", atLocalTime: "12:00" },
      ],
      weekend: [6, 7],
      roll: "preceding",
    },
  },
  {
    text: "Ship leaves Sydney 18:00, 8 Apr 2024. When is 2 days before, 48 hours before, and 2 days before at 17:00?",
    widget: "showCutoffRuler",
    area: "transport",
    // Sydney fell back on Sunday 7 April 2024, so the three readings
    // land an hour apart. A spring-forward date would make PT48H and 17:00
    // coincide.
    args: {
      anchor: "2024-04-08T18:00:00+10:00",
      timeZone: "Australia/Sydney",
      days: 2,
      atLocalTime: "17:00",
    },
  },
  {
    text: "Gate-in closed at 17:00 on 12 June 2024 in Rotterdam. I arrive at 17:20. Am I late, and by how much?",
    widget: "showCutoffCountdown",
    area: "transport",
    // Rotterdam is on Europe/Amsterdam's clock. The pill pins now, so the
    // seed is reproducible.
    args: {
      cutoff: "2024-06-12T17:00:00+02:00[Europe/Amsterdam]",
      now: "2024-06-12T17:20:00+02:00",
      timeZone: "Europe/Amsterdam",
    },
  },
  {
    text: "Train due 09:00 on 14 June 2024 in London arrived 09:15. Late under a 15-minute tolerance?",
    widget: "showPunctualityBoard",
    area: "transport",
    // London is on British Summer Time in June. Exactly the tolerance is
    // late: the board shows the edge.
    args: {
      pairs: [
        {
          planned: "2024-06-14T09:00:00+01:00",
          actual: "2024-06-14T09:15:00+01:00",
        },
      ],
      late: "PT15M",
    },
  },
  {
    text: "A ship ETA for 20 June 2024 (UTC) went 08:00, 12:00, 17:00 on 1, 5 and 10 June. Has it drifted past 8 hours?",
    widget: "showEtaDrift",
    area: "transport",
    // Each estimate recorded at midnight UTC on its date.
    args: {
      events: [
        {
          classifier: "EST",
          at: "2024-06-20T08:00:00Z",
          recordedAt: "2024-06-01T00:00:00Z",
        },
        {
          classifier: "EST",
          at: "2024-06-20T12:00:00Z",
          recordedAt: "2024-06-05T00:00:00Z",
        },
        {
          classifier: "EST",
          at: "2024-06-20T17:00:00Z",
          recordedAt: "2024-06-10T00:00:00Z",
        },
      ],
      tolerance: "PT8H",
    },
  },
  {
    text: "Helsinki ferries 07:30, 10:30, 13:00, 16:30, 19:30 on 15 June 2024. I arrive 10:05, need 45 min. Which one?",
    widget: "showDepartureBoard",
    area: "transport",
    // Helsinki is UTC+3 in June. The card lists the ferries in time order; the
    // ferry-list preset lists them out of order to show any order works.
    args: {
      after: "2024-06-15T10:05:00+03:00[Europe/Helsinki]",
      departures: [
        "2024-06-15T07:30:00+03:00[Europe/Helsinki]",
        "2024-06-15T10:30:00+03:00[Europe/Helsinki]",
        "2024-06-15T13:00:00+03:00[Europe/Helsinki]",
        "2024-06-15T16:30:00+03:00[Europe/Helsinki]",
        "2024-06-15T19:30:00+03:00[Europe/Helsinki]",
      ],
      minimumConnection: "PT45M",
    },
  },
  {
    text: "A receiver reports Galileo week 1024, 18 seconds in, first era: what UTC time is that?",
    widget: "showGnssWeekDecoder",
    area: "gnss",
    // Galileo's first era is era 0, so the question states its era.
    args: {
      mode: "broadcast",
      counter: "GAL",
      week: 1024,
      timeOfWeekSeconds: 18,
      rolloverEra: "0",
    },
  },
  {
    text: "What do the GPS, Galileo, BeiDou, QZSS, GLONASS and NavIC clocks read at 2024-01-01T00:00:00Z?",
    widget: "showSatelliteClockConverter",
    area: "gnss",
    args: { value: "2024-01-01T00:00:00Z" },
  },
  {
    text: "A NavIC receiver's firmware was built on 2020-01-01: when does it start reporting wrong dates?",
    widget: "showGnssRolloverChecker",
    area: "gnss",
    // The question gives a build date, not an era, and names no date to check.
    args: {
      counter: "IRN-LNAV",
      firmwareNotBefore: "2020-01-01T00:00:00Z",
    },
  },
  {
    text: "An HL7 time of 20240615103000, no offset, from a Kolkata facility. What instant is it?",
    widget: "showHl7TimestampReader",
    area: "healthcare",
    // The question names the IANA zone, so the seed carries it as a literal
    // field; the value states no zone.
    args: { value: "20240615103000", zone1: "Asia/Kolkata" },
  },
  {
    text: "How many leap seconds were inserted from 2000 to 2024, and what was TAI - UTC in 2000?",
    widget: "showLeapSecondTimeline",
    area: "core",
    args: {
      date: "2000-01-01T00:00:00Z",
      from: "2000-01-01T00:00:00Z",
      to: "2024-01-01T00:00:00Z",
    },
  },
  {
    text: "How many seconds really passed from 2016-12-31T23:59:59Z to 2017-01-01T00:00:01Z?",
    widget: "showElapsedVsClock",
    area: "core",
    args: { start: "2016-12-31T23:59:59Z", end: "2017-01-01T00:00:01Z" },
  },
  {
    text: "Why does 2016-12-01T09:00:00+02:00[Europe/Istanbul] no longer resolve?",
    widget: "showStoredTimeAudit",
    area: "core",
    args: {
      values:
        "2016-12-01T09:00:00+02:00[Europe/Istanbul]\n2016-12-01T09:00:00+03:00[Europe/Istanbul]",
    },
  },
  {
    text: "Two holidays fall on a weekend and both move to the next working day. Show me where they land in 2021.",
    widget: "showHolidayRuleBuilder",
    area: "core",
    // The `chain` preset: 25 and 26 December, each moved to the next working
    // day, in a week that closes Saturday and Sunday.
    args: {
      rules: [
        {
          name: "25 Dec",
          kind: "fixed",
          month: 12,
          day: 25,
          observed: { 6: "nextWorkingDay", 7: "nextWorkingDay" },
        },
        {
          name: "26 Dec",
          kind: "fixed",
          month: 12,
          day: 26,
          observed: { 6: "nextWorkingDay", 7: "nextWorkingDay" },
        },
      ],
      weekend: [6, 7],
      year: 2021,
      zone: "Europe/London",
    },
  },
  {
    text: "Where is 25 December observed under different weekend policies?",
    widget: "showObservanceComparator",
    area: "core",
    // The `adjacent` preset, columns included: they are the example's own
    // policies, not a place's.
    args: {
      holidays: [
        { month: 12, day: 25 },
        { month: 12, day: 26 },
      ],
      years: { from: 2020, to: 2031 },
      weekend: [6, 7],
      policies: [
        {},
        { 6: { previous: 5 }, 7: { next: 1 } },
        { 6: { next: 1 }, 7: { next: 1 } },
        { 6: "nextWorkingDay", 7: "nextWorkingDay" },
      ],
    },
  },
  {
    text: "How far apart are the Gregorian and Julian Easters in 2024?",
    widget: "showMovingFeasts",
    area: "core",
    args: { year: 2024 },
  },
  {
    text: "Does my runtime still apply the old 2026 clock change for America/Winnipeg?",
    widget: "showCanadaClockChange",
    area: "core",
    args: { zone: "America/Winnipeg" },
  },
  {
    text: "In a config file, is `1m` a minute or a month?",
    widget: "showDurationParserBench",
    area: "core",
    args: { text: "1m" },
  },
  {
    text: "When was the UUID 017f22e2-79b0-7cc3-98c4-dc0c0c07398f created?",
    widget: "showIdTimestampDecoder",
    area: "core",
    args: { id: "017f22e2-79b0-7cc3-98c4-dc0c0c07398f" },
  },
  {
    text: "How is 2024-01-01T09:00:00+09:00 stored in Parquet, Arrow and protobuf?",
    widget: "showColumnTimestampBridge",
    area: "core",
    args: {
      value: "2024-01-01T09:00:00+09:00",
      unit: "second",
      zone: "Asia/Tokyo",
    },
  },
  {
    text: "Does my runtime still show Africa/Casablanca an hour ahead after 20 September 2026?",
    widget: "showMoroccoClockChange",
    area: "core",
    args: { zone: "Africa/Casablanca" },
  },
  {
    text: "Which US states want to stop changing their clocks, and which already have?",
    widget: "showUsSunshineProtectionAct",
    area: "core",
    args: { view: { kind: "proposals" } },
  },
  {
    text: "When does a `30 1 * * *` cron job run on the night the clocks change in Europe/London?",
    widget: "showCronInAZone",
    area: "core",
    args: {
      line: "30 1 * * *",
      zone: "Europe/London",
      year: 2024,
      change: "1",
    },
  },
  {
    text: "When is a 29 February birthday in a year that has none?",
    widget: "showLeapDayBirthday",
    area: "core",
    args: { value: "--02-29", year: 2023 },
  },
  {
    text: "How many seconds is a 1-year cookie?",
    widget: "showExpiryCalculator",
    area: "core",
    args: { amount: 1, unit: "years", start: "2027-06-15T12:00:00Z" },
  },
  {
    text: "PostgreSQL gave me `2024-03-15 14:30:00+00`. Which gmt call reads it?",
    widget: "showDatabaseTimestampReader",
    area: "core",
    args: { form: "postgresql-timestamptz", value: "2024-03-15 14:30:00+00" },
  },
  {
    text: "What time is @4000000037c219bf2ef02e94?",
    widget: "showTai64nLogReader",
    area: "core",
    args: { values: "@4000000037c219bf2ef02e94" },
  },
  {
    text: "Is the FIX timestamp 20161231-23:59:60.500 a real second, and at what precision?",
    widget: "showFixTimestampReader",
    area: "finance",
    args: { stamp: "20161231-23:59:60.500" },
  },
  {
    text: "How far is TT ahead of UTC at 2026-01-01T00:00:00Z, and how far has TCG drifted from TT?",
    widget: "showTerrestrialTimeStack",
    area: "core",
    args: { value: "2026-01-01T00:00:00Z" },
  },
  {
    text: "Does the SSIM date 01JAN26 read the same as the locale pattern parser's reading, with a window from 2000?",
    widget: "showSsimDateReader",
    area: "aviation",
    args: { value: "01JAN26", yearWindow: 2000, locale: "fr-FR" },
  },
  {
    text: "A METAR says 302350Z and reached us at 00:05 UTC on 1 July 2024. Which day was it observed?",
    widget: "showReportTimeResolver",
    area: "aviation",
    args: { group: "302350Z", reference: "2024-07-01T00:05:00Z" },
  },
  {
    text: "What is the Julian Date of 2026-01-01T12:00:00Z on TT, and why isn't it a whole number?",
    widget: "showJulianDayCounter",
    area: "core",
    args: { value: "2026-01-01T12:00:00Z", read: "instant", scale: "TT" },
  },
  {
    text: "How far does a single Julian Date drift at 2026-06-15T13:47:12.345678912Z?",
    widget: "showDoublePrecisionMeter",
    area: "core",
    args: { value: "2026-06-15T13:47:12.345678912Z" },
  },
  {
    text: "What instant is the CCSDS time code 2016-366T23:59:60.5Z?",
    widget: "showCcsdsTimeCodeDecoder",
    area: "core",
    args: { code: "2016-366T23:59:60.5Z" },
  },
  {
    text: "Which date is CCSDS Code B day 061 in 2024, and in 2026?",
    widget: "showCodeBDayRuler",
    area: "core",
    args: { year: 2024, compareYear: 2026, day: 61 },
  },
  {
    text: "Is 2024-06 a valid FHIR instant?",
    widget: "showFhirDateChecker",
    area: "healthcare",
    // The question gives the value exactly; the widget reads it, so nothing is padded here.
    args: { value: "2024-06" },
  },
  {
    text: "Which year does SWIFT read the value date 350615 as, and is 750615 a valid value date?",
    widget: "showSwiftValueDateReader",
    area: "finance",
    args: { value: "350615" },
  },
  {
    text: "Is the GTFS stop time 25:35:00 still part of today's service?",
    widget: "showGtfsTimeReader",
    area: "rail",
    args: { value: "25:35:00" },
  },
  {
    text: "GTFS stop 08:00:00 on 20260329 in Berlin: what instant is it, and why does midnight plus 8 h say 09:00?",
    widget: "showGtfsServiceDayClock",
    area: "rail",
    args: { preset: "spring-forward" },
  },
  {
    text: "A GTFS trip from Madrid to Lisbon on 15 June 2026: which stops does stop_timezone move, and by how much?",
    widget: "showGtfsTripBoard",
    area: "rail",
    args: { preset: "border" },
  },
  {
    text: "A PTP sensor stamped 1704067237 seconds with currentUtcOffset 37. What UTC time is that?",
    widget: "showPtpClockConverter",
    area: "iot",
    args: { seconds: "1704067237", nanoseconds: "0", offset: "37" },
  },
  {
    text: "Our Kolkata office schedule gives no open hours at all. Is it closed, or is the schedule broken?",
    widget: "showScheduleChecker",
    area: "core",
    args: { preset: "kolkata-annotated-holiday" },
  },
  {
    text: "A Tokyo desk is open 09:00–18:00 on weekdays. A ticket lands Friday 17:30. When is an 8-open-hour reply due?",
    widget: "showOpeningHoursBoard",
    area: "core",
    args: {
      preset: "tokyo-desk",
      from: "2024-06-14T17:30:00+09:00",
      duration: "PT8H",
    },
  },
  {
    text: "When is Chinese New Year in 2030, and does my browser agree?",
    widget: "showLunarNewYearFinder",
    area: "core",
    args: { year: 2030 },
  },
  {
    text: "What is 10 July 2024 in the Chinese calendar?",
    widget: "showCalendarConverter",
    area: "core",
    args: { date: "2024-07-10", calendar: "chinese" },
  },
  {
    text: "I was born in a leap month of the Chinese calendar. When is my birthday in 2033?",
    widget: "showLunarBirthday",
    area: "core",
    args: { preset: "leap-fourth", year: 2033 },
  },
  {
    text: "What date is 7 January 2024 in the Julian calendar, and in the Revised Julian calendar?",
    widget: "showCalendricalConverter",
    area: "core",
    args: { preset: "christmas-2024" },
  },
  {
    text: "Add one year to 29 February 2100 in the Julian calendar. Which ISO date is that, and what does ISO give?",
    widget: "showCalendricalBench",
    area: "core",
    args: { preset: "leap-day-plus-year" },
  },
  {
    text: "When does the Julian calendar fall 14 days behind ISO, and when does Revised Julian stop matching?",
    widget: "showCalendarLagRuler",
    area: "core",
    args: { preset: "year-2100" },
  },
  {
    text: "In which ISO years does Julian 25 December not fall at all?",
    widget: "showFixedFeastFinder",
    area: "core",
    args: { preset: "dec-25-1100" },
  },
  {
    text: "Show me the Baháʼí year 183 as months of 19 days.",
    widget: "showNineteenDayYear",
    area: "core",
    args: { preset: "year-183" },
  },
  {
    text: "When are the Twin Holy Birthdays in 2026, and is the office closed?",
    widget: "showTwinBirthdaysFinder",
    area: "core",
    args: { preset: "year-183" },
  },
  {
    text: "It is 11 pm in London. Which Baháʼí day is it?",
    widget: "showSunsetDaySwitch",
    area: "core",
    args: { preset: "evening" },
  },
  {
    text: "When was Tết in 1985, and how far was it from Chinese New Year?",
    widget: "showLunarCalendarsCompared",
    area: "core",
    args: { year: 1985 },
  },
  {
    text: "My family keeps day 20 of the eighth lunar month. Which dates is that from 2026?",
    widget: "showLunarAnniversaryDates",
    area: "core",
    args: { monthCode: "M08", day: 20, year: 2026 },
  },
  {
    text: "Show me the Vietnamese lunar date on every day of February 2030.",
    widget: "showLunarWallCalendar",
    area: "core",
    args: { date: "2030-02-02" },
  },
  {
    text: "For 16 April 2024 the library gives Burmese year 1386, but printed calendars say 1385. Which do I store?",
    widget: "showNewYearInsideTagu",
    area: "core",
    args: { preset: "printed-1385" },
  },
  {
    text: "Which Burmese years since 1300 ME have the extra month, and which also get an extra day?",
    widget: "showWatatYearMap",
    area: "core",
    args: { preset: "since-1312" },
  },
  {
    text: "In the Burmese calendar, which ISO date is month M12, waxing 5, in year 1386?",
    widget: "showWaxingAndWaningDates",
    area: "core",
    args: { preset: "m12-waxing-5" },
  },
  {
    text: "In the Burmese calendar, why does M04 day 15 to M07 day 15 keep its length while its ISO dates move?",
    widget: "showLentWindow",
    area: "core",
    args: { preset: "from-1374" },
  },
  {
    text: "Which day was Long Count 13.0.0.0.0 under correlations 584283 and 584285?",
    widget: "showMayaCorrelationSplit",
    area: "core",
    args: { preset: "end-of-13th-baktun" },
  },
  {
    text: "When did Tzolkʼin 4 · 20 with Haabʼ 18 · 8 last fall on or before 2026-12-22, under correlation 584283?",
    widget: "showCalendarRoundFinder",
    area: "core",
    args: { preset: "long-count-zero-pair" },
  },
  {
    text: "Step Long Count 13.0.0.0.0 forward one katun. Which day is that under correlation 584283?",
    widget: "showLongCountOdometer",
    area: "core",
    args: { preset: "thirteen-baktun" },
  },
  {
    text: "Why does a Tzolkʼin and Haabʼ pair repeat only about every 52 years? Show me today under correlation 584283.",
    widget: "showMayaTwinWheels",
    area: "core",
    args: { preset: "today" },
  },
  {
    text: "Why do three answers exist for December 2033 in the Japanese lunisolar calendar?",
    widget: "showWinter2033Split",
    area: "core",
    args: { preset: "three-codes" },
  },
  {
    text: "Which Sundays of 2033 are tomobiki?",
    widget: "showRokuyoDayFinder",
    area: "core",
    args: { rokuyo: "tomobiki", year: 2033, weekday: 7 },
  },
  {
    text: "Show the rokuyō for February 2017",
    widget: "showRokuyoCalendar",
    area: "core",
    args: { preset: "cycle-break-2017" },
  },
  {
    text: "When is Visakha in Thailand, Laos and Cambodia in 2026?",
    widget: "showHolyDayAcrossThreeCalendars",
    area: "core",
    args: { preset: "visakha-2026" },
  },
  {
    text: "List the full moon and half moon days of the Thai lunar year 2569",
    widget: "showFourMoonDaysPlanner",
    area: "core",
    args: { preset: "thai-2569" },
  },
  {
    text: "Which Buddhist year is 15 January 2026 in Laos and in Thailand?",
    widget: "showBuddhistYearCheck",
    area: "core",
    args: { date: "2026-01-15" },
  },
  {
    text: "Which days does Tibetan month 9 of 2025 skip?",
    widget: "showSkippedAndRepeatedDays",
    area: "core",
    args: { preset: "tibetan-2025-m09" },
  },
  {
    text: "When do Losar and Tsagaan Sar differ around 2022?",
    widget: "showLosarAndTsagaanSar",
    area: "core",
    args: { preset: "month-apart" },
  },
  {
    text: "Which dates were Tibetan day 25 in 2012?",
    widget: "showSameLunarDay",
    area: "core",
    args: { preset: "tibetan-25-2012" },
  },
  {
    text: "Show Tibetan 2024 with its skipped days",
    widget: "showAlmanacYearGrid",
    area: "core",
    args: { preset: "tibetan-2024" },
  },
  {
    text: "What is 16 October 2019 in Bangladesh's Bangla calendar?",
    widget: "showBanglaRuleSplit",
    area: "core",
    args: { preset: "three-answers" },
  },
  {
    text: "1 July 2026 has two month names in the Hindu lunisolar calendar. Which two?",
    widget: "showOneDayThreeMonthNames",
    area: "core",
    args: { preset: "dark-half-2026" },
  },
  {
    text: "Convert a 2083 Bikram Sambat date from a document",
    widget: "showBikramSambatDateCheck",
    area: "core",
    args: { preset: "document-2083" },
  },
  {
    text: "When do the solar months of India and Nepal start in April 2026?",
    widget: "showWhenEachSolarMonthBegins",
    area: "core",
    args: { preset: "april-2026" },
  },
  {
    text: "On which days in December 2025 do India and Nepal print different lunar days?",
    widget: "showIndiaAndNepalDayByDay",
    area: "core",
    args: { preset: "differs-2025" },
  },
  {
    text: "When is Navroz in 2026 in the three Zoroastrian calendars?",
    widget: "showOneFestivalThreeDates",
    area: "core",
    args: { preset: "navroz-2026" },
  },
  {
    text: "Which days come before the Zoroastrian new year in 2024?",
    widget: "showDaysBeforeNewYear",
    area: "core",
    args: { preset: "with-leap-day" },
  },
  {
    text: "Born on 16 July 1980 before sunrise: when is the Zoroastrian birthday?",
    widget: "showBirthdayBySunrise",
    area: "core",
    args: { preset: "before-sunrise-1980" },
  },
  {
    text: "A letter from Dhaka is dated 30 Falgun 1430 and 14 March 2024. Do the two dates match?",
    widget: "showPrintedBanglaDateCheck",
    area: "core",
    args: { preset: "two-rules" },
  },
  {
    text: "Which ISO date is 31 Phagun 555 in the Nanakshahi calendar of 2003?",
    widget: "showPrintedNanakshahiDateCheck",
    area: "core",
    args: { preset: "leap-day-pair" },
  },
  {
    text: "Which weekday is 1 Chet in the Nanakshahi calendar of 2003 over the next eight years?",
    widget: "showNanakshahiDatesAcrossYears",
    area: "core",
    args: { preset: "new-year-day" },
  },
  {
    text: "What is 29 February 2024 in other calendars?",
    widget: "showWhere29FebruaryGoes",
    area: "core",
    args: { preset: "year-2024" },
  },
  {
    text: "When does 30 Falgun come back in Bangladesh's Bangla calendar?",
    widget: "showBanglaAnniversaryDates",
    area: "core",
    args: { preset: "leap-falgun-2019" },
  },
  {
    text: "Two calendars use a 5° and 8° crescent rule. Why do they start M09 of 1447 on different days?",
    widget: "showCrescentMonthStarts",
    area: "core",
    args: { preset: "same-numbers-two-days" },
  },
  {
    text: "M10 of 1443 was announced a day earlier than computed. Which other months move?",
    widget: "showAnnouncedMonthStart",
    area: "core",
    args: { preset: "one-day-early" },
  },
  {
    text: "When does Ramadan (M09) start in the next eight years under a 3° and 6.4° rule at Kuala Lumpur?",
    widget: "showRamadanAcrossYears",
    area: "core",
    args: { preset: "from-1447" },
  },
  {
    text: "How far can the 3\u00b0 and 6.4\u00b0 crescent values move before M09 of 1447 starts on another day at Kuala Lumpur?",
    widget: "showCrescentThresholdMap",
    area: "core",
    args: { preset: "kuala-lumpur-1447-m09" },
  },
];

/** The rail call a starter card makes on click: a stable id per starter, so a
 * second click on the same card does not remount an identical widget. */
export function starterWidgetCall(starter: (typeof CHAT_STARTERS)[number]): {
  toolCallId: string;
  toolName: DoxToolName;
  input: Readonly<Record<string, unknown>>;
} {
  return {
    toolCallId: `starter-${starter.widget}`,
    toolName: starter.widget,
    input: starter.args,
  };
}

/** The starters grouped by area, for the examples panel: areas in
 * `EXAMPLE_AREAS` order, each list in `CHAT_STARTERS` order, empty areas
 * omitted. */
export function startersByArea(): {
  area: ExampleArea;
  label: string;
  starters: (typeof CHAT_STARTERS)[number][];
}[] {
  return EXAMPLE_AREAS.map(({ id, label }) => ({
    area: id,
    label,
    starters: CHAT_STARTERS.filter((starter) => starter.area === id),
  })).filter((group) => group.starters.length > 0);
}

/**
 * DOX-C3b (#139) — linking to a widget's state from the chat transcript.
 *
 * ## Why a new convention rather than reusing the scrubber's
 *
 * The only URL-state mechanism in the app is `multi-zone-scrubber.ts`'s
 * `encodeState`/`decodeState`, and it cannot serve this:
 *
 *   - Its params (`tz`, `t`) are unnamespaced, and **every** reference page imports all three
 *     widget components, so a bare `?zone=` is ambiguous about which widget it addresses.
 *   - It writes the *current* page's pathname, so from `/dox` it would produce
 *     `/dox?tz=…`, which no route can rehydrate.
 *   - Its decoder filters zone ids through the globe's coordinate table, so it is not general.
 *
 * The scrubber's existing links stay as they are; migrating them would break every shared one.
 * ## The shape
 *
 *     <the widget's own /tools page>?w=<kind>&wa=<compact JSON>
 *
 * `w` disambiguates which widget on the page is being addressed. `wa` is the arguments,
 * URL-encoded JSON, validated on the way back in by **the same zod schema as the tool input**:
 * one schema, three consumers (the model's tool call, the rail mount, and this). URL-encoding
 * rather than base64 because a hand-editable link is worth more than a shorter one.
 *
 * `JSON.parse` here is not the dynamic code execution the DoD forbids: it
 * produces data, which is then schema-checked, and the registry's dispatch is a
 * fixed object literal. See `widget-registry.ts`.
 */

import { SCHEDULE_TEXT_MAX } from "./schedule-text-max";
import { withBase } from "./site";
import { WIDGET_PAGE_PATHS, type WidgetKind } from "./widget-kinds";

export { WIDGET_PAGE_PATHS, type WidgetKind };

/** A tool to open and the permalink keys that seed it, for a cross-link. */
export interface ToolHandoff {
  kind: WidgetKind;
  args: Record<string, string>;
}

/** The permalink a handoff opens, or `null` while the link has nothing to send. */
export function handoffHref(handoff: ToolHandoff | null): string | null {
  return handoff === null
    ? null
    : encodeWidgetPermalink(handoff.kind, handoff.args);
}

export function encodeWidgetPermalink(
  kind: WidgetKind,
  args: Record<string, unknown>,
): string {
  const params = new URLSearchParams({ w: kind, wa: JSON.stringify(args) });
  if (holdsMonthCode(kind, args)) params.set(CODES_PARAM, CODES_NOW);
  return `${withBase(WIDGET_PAGE_PATHS[kind])}?${params.toString()}`;
}

/** The tools whose links name a Tibetan or Mongolian month. */
const MONTH_CODE_KINDS: ReadonlySet<string> = new Set([
  "almanac-year-grid",
  "skipped-and-repeated-days",
]);
const CODES_PARAM = "codes";
const CODES_NOW = "2";

function holdsMonthCode(
  kind: string,
  args: unknown,
): args is { month: string } {
  return (
    MONTH_CODE_KINDS.has(kind) &&
    typeof (args as { month?: unknown } | null)?.month === "string"
  );
}

/**
 * A link without the version mark names a leap month by the month it comes before, `M05L`. That
 * month's code is now that of the month it comes after, `M04L`, and `M00L` when it opens the year.
 */
function inCurrentCodes(kind: string, args: unknown): unknown {
  if (!holdsMonthCode(kind, args)) return args;
  const leap = /^M(0[1-9]|1[0-2])L$/.exec(args.month);
  return leap === null
    ? args
    : { ...args, month: `M${String(Number(leap[1]) - 1).padStart(2, "0")}L` };
}

/**
 * Read a permalink back.
 *
 * Returns the raw parsed args — the caller validates them with the widget's own
 * schema, because that schema is the single source of truth about what a valid
 * call looks like and this module should not hold a second opinion.
 */
export function decodeWidgetPermalink(
  search: string,
): { kind: WidgetKind; args: unknown } | null {
  const params = new URLSearchParams(
    search.startsWith("?") ? search.slice(1) : search,
  );
  const kind = params.get("w");
  const raw = params.get("wa");
  if (!kind || !raw) return null;
  if (!(kind in WIDGET_PAGE_PATHS)) return null;

  try {
    const args: unknown = JSON.parse(raw);
    return {
      kind: kind as WidgetKind,
      args:
        params.get(CODES_PARAM) === CODES_NOW
          ? args
          : inCurrentCodes(kind, args),
    };
  } catch {
    // A hand-mangled or truncated link is a missing permalink, not an error.
    return null;
  }
}

/**
 * Keys whose value is a list of lines, so 64 characters would drop all but one
 * short line. `values` is the chat schema's own bound (`showStoredTimeAuditInput`);
 * `rules` and `holidays` hold a year's rules or closing dates.
 */
const LONG_STRING_KEYS: Readonly<Record<string, number>> = {
  values: 1000,
  // A rule per line (the Holiday Rule Builder). The bound is the longest list
  // `showHolidayRuleBuilderInput` accepts, so no list the chat sends is dropped
  // from its own link: 12 `dates` rules, each a 64-character name, `;d;`, 60
  // dates of up to 64 characters and 59 commas. A name or date of separators
  // doubles when escaped (`formatRuleLine`), so that is 12 × 7,870 characters
  // and 11 newlines, 94,451. Twelve rules of 60 real dates are about 9,000.
  rules: 95_000,
  // A calendar's dates (the Free Time Ledger and the Cut-off Stack read
  // `holidays` too: a year of closures runs past 64 characters, six dates).
  holidays: 1000,
  // A trip's stop_times.txt rows (the GTFS Trip Board): 12 rows of up to 150 characters, and the
  // reader and the chat schema refuse a paste over 2,000.
  stopTimes: 2000,
  // An OperatingSchedule's JSON text (the Operating Schedule Checker): the chat schema's own bound.
  schedule: SCHEDULE_TEXT_MAX,
};

/**
 * Keys whose empty string is a value, an empty list: no weekend (the Holiday
 * Rule Builder, the Observance Comparator, the Free Time Ledger) or no offsets
 * (Moving Feasts). Every other empty string is a missing value, so the widget
 * keeps its default.
 */
const EMPTY_LIST_KEYS: ReadonlySet<string> = new Set(["weekend", "offsets"]);

/**
 * The string bound for the two CORE-56 tools, in place of the default 64: a
 * zoned value runs to about 70 characters, so their fields and links take 96.
 * Other tools keep 64.
 */
const KIND_STRING_CAPS: Readonly<Partial<Record<WidgetKind, number>>> = {
  iddecode: 96,
  colbridge: 96,
  dbstamp: 96,
  "sunset-day-switch": 96,
};

/**
 * Keys whose empty string is a real answer for one tool: the ID Timestamp
 * Decoder's blank identifier must come back blank, not as the default UUID.
 */
const EMPTY_KEYS_BY_KIND: Readonly<
  Partial<Record<WidgetKind, ReadonlySet<string>>>
> = {
  iddecode: new Set(["id"]),
  // A reader may clear the field, and an empty value is the NO SIGNAL state.
  leapday: new Set(["value"]),
  "calendar-converter": new Set(["date"]),
  "lunar-birthday": new Set(["birth"]),
  "calendrical-converter": new Set(["date"]),
  "calendrical-bench": new Set(["start", "years", "months", "weeks", "days"]),
  // A cleared year is the empty state: the link must open on the empty year, not the default.
  "calendar-lag-ruler": new Set(["year"]),
  // A cleared day or year is the NO SIGNAL state: the link must open on it, not the default.
  "fixed-feast-finder": new Set(["day", "year"]),
  "nineteen-day-year": new Set(["year"]),
  "twin-birthdays-finder": new Set(["year"]),
  // A cleared moment or sunset is a state of its own: awaiting or NO SIGNAL, not the default.
  "sunset-day-switch": new Set(["moment", "sunset"]),
  "lunar-calendars-compared": new Set(["year"]),
  "lunar-anniversary-dates": new Set(["day", "year"]),
  // A cleared or refused date is the NO SIGNAL state: the link must open on it, not the default.
  "lunar-wall-calendar": new Set(["date"]),
  // A cleared year is the NO SIGNAL state: the link must open on it, not the default.
  "new-year-inside-tagu": new Set(["year"]),
  // A cleared year is the NO SIGNAL state: the link must open on it, not the default.
  "watat-year-map": new Set(["firstYear", "year"]),
  // A cleared year, fortnight day or date is the NO SIGNAL state: the link must open on it, not the default.
  "waxing-and-waning-dates": new Set(["year", "fortnightDay", "date"]),
  // A cleared year or day is the NO SIGNAL state: the link must open on it, not the default.
  "holy-day-across-three-calendars": new Set(["year", "dayOfMonth"]),
  // A cleared year is the NO SIGNAL state: the link must open on it, not the default.
  "four-moon-days-planner": new Set(["year"]),
  // A cleared date is the NO SIGNAL state: the link must open on it, not on today.
  "buddhist-year-check": new Set(["date"]),
  // A cleared start is the NO SIGNAL state: the link must open on it, not the default.
  "same-lunar-day": new Set(["start"]),
  // A cleared year is the NO SIGNAL state: the link must open on it, not the default.
  "skipped-and-repeated-days": new Set(["year"]),
  // A cleared first year is the NO SIGNAL state: the link must open on it, not the default.
  "losar-and-tsagaan-sar": new Set(["from"]),
  "almanac-year-grid": new Set(["year"]),
  // A cleared date is NO SIGNAL: the link must open cleared, not on today.
  "bangla-rule-split": new Set(["date"]),
  "one-festival-three-dates": new Set(["day", "year"]),
  "days-before-new-year": new Set(["year"]),
  "birthday-by-sunrise": new Set(["date", "first"]),
  "one-day-three-month-names": new Set(["date"]),
  "bikram-sambat-date-check": new Set(["year", "day", "date"]),
  "when-each-solar-month-begins": new Set(["date"]),
  "india-and-nepal-day-by-day": new Set(["date"]),
  "printed-bangla-date-check": new Set(["year", "day", "date"]),
  "printed-nanakshahi-date-check": new Set(["year", "day", "date"]),
  // A cleared week day is "Any day", and a cleared date is NO SIGNAL.
  "pawukon-cycle-map": new Set(["date", "first", "second"]),
  "galungan-across-the-years": new Set(["firstYear"]),
  "ten-weeks-side-by-side": new Set(["date"]),
  // A cleared date is NO SIGNAL: the link must open cleared, not on the preset.
  "balinese-birthday": new Set(["birth", "from"]),
  // A cleared year or value is the NO SIGNAL state: the link must open on it, not the preset.
  "javanese-month-starts": new Set([
    "year",
    "altitude",
    "elongation",
    "latitude",
    "longitude",
    "zone",
  ]),
  // A cleared year is NO SIGNAL: the link must open cleared, not on the reader's own year.
  "eight-year-windu": new Set(["year"]),
  // A cleared date is a state of its own: the link must open cleared, not on the preset.
  "weton-wheel": new Set(["birth", "from"]),
  "one-day-two-kurup": new Set(["date"]),
  // A cleared year or day is NO SIGNAL: the link must open cleared, not on the preset.
  "bangla-anniversary-dates": new Set(["year", "day"]),
  "nanakshahi-dates-across-years": new Set(["year", "day"]),
  "where-29-february-goes": new Set(["year"]),
  // A cleared year or value is the NO SIGNAL state: the link must open on it, not the default.
  "crescent-month-starts": new Set([
    "year",
    "altitude",
    "elongation",
    "latitude",
    "longitude",
    "zone",
  ]),
  // A cleared year, date or value is a state of its own: the link must open on it.
  "ramadan-across-years": new Set([
    "firstYear",
    "year",
    "altitude",
    "elongation",
    "latitude",
    "longitude",
    "zone",
  ]),
  "crescent-threshold-map": new Set([
    "year",
    "altitude",
    "elongation",
    "latitude",
    "longitude",
    "zone",
  ]),
  "announced-month-start": new Set([
    "year",
    "announced",
    "before",
    "altitude",
    "elongation",
    "latitude",
    "longitude",
    "zone",
  ]),
  "lent-window": new Set([
    "firstYear",
    "year",
    "startMonth",
    "startDay",
    "endMonth",
    "endDay",
  ]),
  // A cleared correlation or value is the empty state: the link must open on it, not the default.
  "maya-correlation-split": new Set(["a", "b", "value"]),
  // A cleared field is a state of its own: blank or NO SIGNAL, not the preset.
  "calendar-round-finder": new Set([
    "tzNumber",
    "tzName",
    "haabMonth",
    "haabDay",
    "onOrBefore",
    "correlation",
  ]),
  "long-count-odometer": new Set(["longCount", "correlation"]),
  "maya-twin-wheels": new Set(["end", "correlation"]),
  // A cleared date or lunar field is NO SIGNAL: the link must open cleared, not on the default.
  "winter-2033-split": new Set(["date", "year", "monthCode", "day"]),
  // A cleared year is NO SIGNAL: the link must open cleared, not on the reader's year.
  "rokuyo-day-finder": new Set(["year"]),
  // A cleared date is NO SIGNAL: the link must open cleared, not on today.
  "rokuyo-calendar": new Set(["date"]),
  // A cleared amount or start is the `no result` state, not a missing value.
  expiry: new Set(["amount", "start"]),
  // A cleared field or zone is a state of its own: the form reads it, not the default.
  dbstamp: new Set(["value", "value2", "value3", "zone"]),
  // A cleared stamp or instant is the empty state: the link must open cleared, not on the default.
  fixstamp: new Set(["stamp", "write"]),
  // A cleared value, window or date is a state of its own: a blank window is the no-date reason, and the link must open on it.
  ssim: new Set(["value", "window", "date"]),
  // A blank group, reference, item or window is a state of its own: a blank reference is the no-reference reason and a blank window the no-window reason.
  reporttime: new Set(["group", "ref", "b", "c", "window"]),
  // A cleared code or instant is the empty state: the link must open cleared, not on the default.
  ccsds: new Set(["code", "instant"]),
  // A cleared year is the empty state: the link must open on the empty year, not the default.
  dayruler: new Set(["year", "compare"]),
  // A cleared value or date is a real answer: the link must open cleared, not on the default preset.
  swiftdate: new Set(["value", "date"]),
  // A cleared time or seconds box is the empty state: the link must open cleared, not on the default preset.
  gtfstime: new Set(["value", "seconds", "dayOverflow"]),
  // A cleared box is the empty state: the link must open cleared, not on the default preset.
  gtfsday: new Set(["serviceDate", "time", "timeZone"]),
  gtfstrip: new Set(["stopTimes", "date", "zone"]),
  ptpclock: new Set(["seconds", "nanoseconds", "offset", "instant"]),
};

/**
 * The Sunshine Protection Act's one argument is a nested `view`, which the flat reader below
 * would drop. A `view` that is not `today` or `proposals`, or whose place is not a short string,
 * is a missing value: the page opens on Today, unpinned.
 */
function sunshineSeed(args: Record<string, unknown>): Record<string, unknown> {
  const view = args["view"];
  if (typeof view !== "object" || view === null || Array.isArray(view))
    return {};
  const { kind, zone, state } = view as Record<string, unknown>;
  const place = (value: unknown): string | undefined =>
    typeof value === "string" && value.length >= 1 && value.length <= 64
      ? value
      : undefined;
  if (kind === "today") {
    const id = place(zone);
    return { view: id === undefined ? { kind } : { kind, zone: id } };
  }
  if (kind === "proposals") {
    const id = place(state);
    return { view: id === undefined ? { kind } : { kind, state: id } };
  }
  return {};
}

/**
 * Read this page's own permalink, if it carries one for `kind`.
 *
 * Called from each widget's page bootstrap, so a link copied out of the chat —
 * or written by hand into a guide, as `/tools/dst-inspector/` does — arrives
 * showing the state it names rather than the widget's defaults.
 *
 * ## Why the checks here are structural rather than a zod parse
 *
 * The tool path already validates with the real schemas, twice: at the edge in
 * the Worker and again in `widget-registry.ts` before mounting. This is the
 * *other* entrance, and it has a different constraint — it runs on the widget's
 * own page, which must not drag `zod` (and through `dox-tools.ts`, the whole
 * `ai` package) into a documentation page's bundle for the sake of reading four
 * query parameters.
 *
 * So: shapes and ranges are checked here, and everything interpolated into
 * markup is escaped at the template boundary by `escapeAttr` regardless of
 * which entrance it came through. The escaping is what actually makes this
 * safe; these checks stop a nonsense value producing a confusing widget.
 */
export function seedFromLocation(
  kind: WidgetKind,
  search: string = typeof window === "undefined" ? "" : window.location.search,
): Record<string, unknown> {
  const decoded = decodeWidgetPermalink(search);
  if (!decoded || decoded.kind !== kind) return {};
  const args = decoded.args;
  if (typeof args !== "object" || args === null || Array.isArray(args))
    return {};
  if (kind === "sunshineact")
    return sunshineSeed(args as Record<string, unknown>);

  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(args as Record<string, unknown>)) {
    // Strings are capped rather than pattern-matched: the widgets already fall
    // back to a default for anything they cannot use, and a length bound is
    // what stops a hostile link bloating the page. A key that carries a list
    // of lines has its own, larger bound (`LONG_STRING_KEYS`).
    const cap = LONG_STRING_KEYS[key] ?? KIND_STRING_CAPS[kind] ?? 64;
    const least =
      EMPTY_LIST_KEYS.has(key) || EMPTY_KEYS_BY_KIND[kind]?.has(key) ? 0 : 1;
    if (
      typeof value === "string" &&
      value.length >= least &&
      value.length <= cap
    ) {
      out[key] = value;
    } else if (
      typeof value === "number" &&
      Number.isInteger(value) &&
      value >= 1900 &&
      value <= 2100
    ) {
      out[key] = value;
    }
  }
  return out;
}

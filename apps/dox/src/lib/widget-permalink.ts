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

import { withBase } from "./site";
import { WIDGET_PAGE_PATHS, type WidgetKind } from "./widget-kinds";
import {
  BOOLEAN_SEED_KEYS,
  EMPTY_KEYS_BY_KIND,
  EMPTY_LIST_KEYS,
  KIND_STRING_CAPS,
  LONG_STRING_KEYS,
  NUMBER_SEED_KEYS,
} from "./widget-seed-keys";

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
    } else if (typeof value === "number" && Number.isFinite(value)) {
      out[key] = NUMBER_SEED_KEYS[kind]?.includes(key) ? value : String(value);
    } else if (
      typeof value === "boolean" &&
      BOOLEAN_SEED_KEYS[kind]?.includes(key)
    ) {
      out[key] = value;
    }
  }
  return out;
}

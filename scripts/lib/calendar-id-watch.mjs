/**
 * The calendar-id canary's pure decisions. GMT computes some calendars (Julian, Revised Julian,
 * Armenian, Baháʼí, Vietnamese, Burmese, Maya, Japanese lunisolar, Thai, Lao, Khmer, Tibetan,
 * Mongolian, Bangla, Islamic by crescent criteria, Hindu lunisolar and solar, Bikram Sambat, Nepal
 * Sambat, Zoroastrian, Nanakshahi, Balinese Pawukon, Javanese, later others) as ISO dates because no calendar id
 * exists for them. The day CLDR, ICU4X or an engine names one, the rolling `temporal-oracle` issue says so and
 * the owner decides whether GMT moves. The check reports; it never switches GMT over.
 *
 * Retired when every calendar GMT computes without an id has a CLDR id that every engine accepts
 * and GMT uses it (waits on CLDR-17059, CLDR-19966, CLDR-7710, CLDR-8081, CLDR-19972, CLDR-19974,
 * CLDR-19975, CLDR-19976, CLDR-19983, CLDR-19984, CLDR-19986, CLDR-19987, CLDR-19988, CLDR-19989,
 * CLDR-19990 and CLDR-11440).
 *
 * Node built-ins only and no side effect on import. Nothing here reads a file, the network (the
 * fetch is passed in), the process or the clock, so the rules are tested offline
 * (`calendar-id-watch.test.mjs`).
 */

/**
 * The calendars GMT computes without an id. A later story appends its row with the ids that
 * calendar would most likely get. The Revised Julian candidates are the id CLDR-17059 proposes
 * and its word-order twin; both stay until CLDR settles one. The Armenian candidate follows how CLDR
 * names its other types, after the calendar (`coptic`, `ethiopic`, `persian`). CLDR-7710 asks for a
 * "Badí" calendar and CLDR-10071 calls it "Wondrous/Badi", so `bahai` and `badi` are both watched.
 * `vietnamese` itself can never be an id: each part of a Unicode calendar type has 3 to 8 letters or digits (UTS #35) and
 * the word has 10, so its candidates are the two short forms. `myanmar` is the type cldr PR #3806
 * proposes; `burmese` is the English name CLDR gives the `my` language.
 * `maya` and `mayan` are both 4 to 8 letters, so either
 * is a valid type: `maya` follows CLDR's habit of naming a type after the calendar, `mayan` is the adjective.
 * `lunisolar` has 9 letters, so the Japanese lunisolar calendar's candidates are `kyureki`, its
 * Japanese name, and `tenpo`, the era of its last official rule.
 * The Thai, Lao and Khmer lunar calendars each have two candidates: the bare name, after CLDR's habit,
 * and the `-lunar` form. `chhankitek` has 10 letters, so it can never be one part of a type, and
 * `buddhist` already names a solar calendar. CLDR may instead give one id to all three; the report
 * switches nothing, so the owner decides then.
 * CLDR-11440 and cldr PR #1280 propose `tibetan` for the Phugpa calendar, and `tibetan-tsurphu` for the
 * Tsurphu one, which GMT does not compute. `mongolian` has nine letters, so it can never be a type;
 * `mongol` is the one CLDR-19976 suggests.
 * `bangla-revised` is the name GMT suggests to CLDR for Bangladesh's calendar. Apple's ICU fork already uses
 * `bangla` for a Hindu solar calendar with other dates (`HinduSolarBanglaCalendar` in its `hinducal.h`), and
 * `bengali`, the English name CLDR gives the `bn` language, could mean that one too. So read a report on
 * either before GMT uses the id. `bangladesh` has 10 letters, so it can never be one part of a type.
 * CLDR writes a variant of a type as `islamic-` and a word, and each part of a type has 3 to 8 letters
 * or digits (UTS #35 § 3.2, `type`), so the two candidates for the Islamic calendar by crescent
 * criteria are `islamic-mabims` and `islamic-unified`. CLDR-19984 proposes both, and no
 * earlier proposal names either.
 * CLDR-19986 asks for a type for Bikram Sambat and suggests `bikram`. No CLDR proposal asks for an id
 * for the Hindu calendars or Nepal Sambat. `vikram`, `tamil` and
 * `odia` are ids in Apple's ICU fork (`hinducal.h`), which also has `gujarati`, `kannada`, `marathi`
 * and `telugu`; Temporal must refuse them (tc39/test262#5051), so a finding means Temporal accepts
 * one or `Intl` lists it. `hindu`, `kollam`, `bikram`, `nepali`, `nepal-sambat` and `newar` follow
 * CLDR's habit of naming a type after the calendar, its place or its people.
 *
 * Each part of a Unicode calendar type has 3 to 8 letters or digits (UTS #35), so `zoroastrian` and
 * `shahenshahi` (11 each) can never be ids; `shenshai` is the short spelling communities print.
 * CLDR-19989 suggests `shenshai`, `kadmi` and `fasli`; `parsi` names the people. `fasli` is also the
 * name of an Indian land-revenue year, so read a report on it before acting.
 *
 * `nanakshahi` has 10 letters, so it can never be one part of a type (UTS #35 § 3.2, `type`); its
 * candidates are `nanak`, after Guru Nanak, from whom the calendar counts its years, and `sikh`,
 * its people. CLDR-19988 asks for the type and suggests `nanak`. A report on either needs reading
 * before GMT uses the id: it may mean the calendar the SGPC has published since 2010 under the same
 * name, whose dates differ.
 *
 * `pawukon` names the Balinese 210-day cycle itself, which is CLDR's habit; `balinese`, 8 letters, is
 * the longest one part of a type can be. `balinese` could also mean the Balinese Saka calendar, so read
 * a report on it before GMT uses the id.
 *
 * `javanese`, 8 letters, is the longest one part of a type can be (UTS #35 § 3.2, `type`), and follows
 * CLDR's habit of naming a type after the calendar or its people. CLDR-19990 asks for it. A report on it
 * needs reading before GMT uses the id: the type may mean the Asapon or the Aboge count, whose dates are one day apart.
 */
export const WATCHED = Object.freeze([
  { id: "julian", story: "CORE-118", candidates: ["julian"] },
  {
    id: "revised-julian",
    story: "CORE-118",
    candidates: ["julian-revised", "revised-julian"],
  },
  { id: "armenian", story: "CORE-123", candidates: ["armenian"] },
  { id: "bahai", story: "CORE-124", candidates: ["bahai", "badi"] },
  { id: "vietnamese", story: "CORE-119", candidates: ["vietnam", "viet"] },
  { id: "burmese", story: "CORE-122", candidates: ["myanmar", "burmese"] },
  { id: "maya", story: "CORE-125", candidates: ["maya", "mayan"] },
  {
    id: "japanese-lunisolar",
    story: "CORE-128",
    candidates: ["kyureki", "tenpo"],
  },
  { id: "thai-lunar", story: "CORE-129", candidates: ["thai", "thai-lunar"] },
  { id: "lao-lunar", story: "CORE-129", candidates: ["lao", "lao-lunar"] },
  {
    id: "khmer-lunar",
    story: "CORE-129",
    candidates: ["khmer", "khmer-lunar"],
  },
  {
    id: "tibetan",
    story: "CORE-121",
    candidates: ["tibetan", "tibetan-phugpa"],
  },
  { id: "mongolian", story: "CORE-121", candidates: ["mongol"] },
  {
    id: "bangla",
    story: "CORE-130",
    candidates: ["bangla-revised", "bangla", "bengali"],
  },
  {
    id: "islamic-crescent",
    story: "CORE-131",
    candidates: ["islamic-mabims", "islamic-unified"],
  },
  {
    id: "hindu-lunisolar",
    story: "CORE-120",
    candidates: ["hindu", "vikram"],
  },
  {
    id: "hindu-solar",
    story: "CORE-120",
    candidates: ["tamil", "odia", "kollam"],
  },
  {
    id: "bikram-sambat",
    story: "CORE-120",
    candidates: ["bikram", "nepali"],
  },
  {
    id: "nepal-sambat",
    story: "CORE-120",
    candidates: ["nepal-sambat", "newar"],
  },
  {
    id: "zoroastrian",
    story: "CORE-132",
    candidates: ["shenshai", "kadmi", "fasli", "parsi"],
  },
  { id: "nanakshahi", story: "CORE-133", candidates: ["nanak", "sikh"] },
  {
    id: "balinese-pawukon",
    story: "CORE-134",
    candidates: ["pawukon", "balinese"],
  },
  { id: "javanese", story: "CORE-135", candidates: ["javanese"] },
]);

/** Every watched candidate id, in watch order. */
export const WATCHED_CANDIDATES = Object.freeze(
  WATCHED.flatMap((watch) => watch.candidates),
);

/**
 * The `type` list of CLDR `common/bcp47/calendar.xml` under `key name="ca"`, read 2026-12-12 on
 * main (file last changed in commit 055d248f, 2025-12-04): 18 types.
 */
export const KNOWN_CLDR_TYPES = Object.freeze([
  "buddhist",
  "chinese",
  "coptic",
  "dangi",
  "ethioaa",
  "ethiopic",
  "gregory",
  "hebrew",
  "indian",
  "islamic",
  "islamic-civil",
  "islamic-rgsa",
  "islamic-tbla",
  "islamic-umalqura",
  "iso8601",
  "japanese",
  "persian",
  "roc",
]);

/** The aliases and the deprecated name the same file gives those types (same read). */
export const KNOWN_CLDR_ALIASES = Object.freeze([
  "ethiopic-amete-alem",
  "gregorian",
  "islamicc",
]);

/**
 * The variant names of `CalendarAlgorithm`, with its nested Hijri ones, in ICU4X
 * `components/locale_core/src/preferences/extensions/unicode/keywords/calendar.rs`, read
 * 2026-12-12 on main (last change to the file: 281a76ee, 2026-08-31). Julian and Revised Julian
 * are absent; ICU4X #5086 tracks the latter.
 */
export const KNOWN_ICU4X_ALGORITHMS = Object.freeze([
  "Buddhist",
  "Chinese",
  "Civil",
  "Coptic",
  "Dangi",
  "Ethioaa",
  "Ethiopic",
  "Gregory",
  "Hebrew",
  "Hijri",
  "Indian",
  "Iso8601",
  "Japanese",
  "Persian",
  "Rgsa",
  "Roc",
  "Tbla",
  "Umalqura",
]);

export const CLDR_URL =
  "https://raw.githubusercontent.com/unicode-org/cldr/main/common/bcp47/calendar.xml";
export const ICU4X_URL =
  "https://raw.githubusercontent.com/unicode-org/icu4x/main/components/locale_core/src/preferences/extensions/unicode/keywords/calendar.rs";

/** The verdict source of the network reads. */
export const SOURCES_SOURCE = "calendar-ids-sources";
/** The engine legs, in report order. */
export const ENGINE_LEGS = Object.freeze([
  "node",
  "chromium",
  "firefox",
  "webkit",
  "webkit-macos",
]);
/** The verdict source of an engine leg. @param {string} leg */
export const engineSource = (leg) => `calendar-ids-${leg}`;
/** Every verdict source the check writes. */
export const CALENDAR_ID_SOURCES = Object.freeze([
  ...ENGINE_LEGS.map(engineSource),
  SOURCES_SOURCE,
]);

/**
 * @typedef {{ from: "accepted" | "throws" | "no-temporal", resolved: string | null }} CandidateResult
 * @typedef {{ candidates: Record<string, CandidateResult>, supported: string[] | null }} Probe
 * @typedef {{ source: string, status: "ran", leg: string, probe: Probe }} EngineVerdict
 * @typedef {{ status: "ran", values: string[] } | { status: "could-not-run", message: string }} SourcePart
 * @typedef {{ source: "calendar-ids-sources", status: "ran", cldr: SourcePart, icu4x: SourcePart }} SourcesVerdict
 * @typedef {{ lines: string[], failed: { source: string, message: string }[] }} Report
 */

/** @param {string} leg @param {Probe} probe @returns {EngineVerdict} */
export function engineVerdict(leg, probe) {
  return { source: engineSource(leg), status: "ran", leg, probe };
}

/** @param {SourcePart} cldr @param {SourcePart} icu4x @returns {SourcesVerdict} */
export function sourcesVerdict(cldr, icu4x) {
  return { source: SOURCES_SOURCE, status: "ran", cldr, icu4x };
}

/**
 * The `ca` types and their aliases from `calendar.xml`: every `type` name and `alias` word under
 * `key name="ca"`. Throws when the key or every type is missing, so a changed file shape is "did
 * not run", never "nothing new".
 * @param {string} xml
 * @returns {string[]}  sorted
 */
export function parseCldrTypes(xml) {
  const key = /<key\s[^>]*name="ca"[^>]*>([\s\S]*?)<\/key>/.exec(xml);
  if (!key) throw new Error('calendar.xml has no key name="ca"');
  const names = new Set();
  for (const tag of key[1].matchAll(/<type\s[^>]*>/g)) {
    const name = /\bname="([^"]+)"/.exec(tag[0])?.[1];
    if (name) names.add(name);
    const alias = /\balias="([^"]+)"/.exec(tag[0])?.[1];
    for (const word of alias?.split(/\s+/) ?? []) if (word) names.add(word);
  }
  if (names.size === 0)
    throw new Error('calendar.xml lists no type under "ca"');
  return [...names].sort();
}

/**
 * The variant names of `enum CalendarAlgorithm` in `calendar.rs`: every `=> Name` arm of the
 * enum, the nested Hijri ones included. Throws when the enum is missing or has no arm.
 * @param {string} rust
 * @returns {string[]}  sorted
 */
export function parseIcu4xAlgorithms(rust) {
  const start = rust.search(/\bCalendarAlgorithm\s*\{/);
  if (start === -1)
    throw new Error("calendar.rs has no CalendarAlgorithm enum");
  const rest = rust.slice(start);
  const end = rest.search(/\}\s*,\s*"ca"/);
  const body = end === -1 ? rest : rest.slice(0, end);
  const names = new Set(
    [...body.matchAll(/=>\s*([A-Z]\w*)/g)].map((m) => m[1]),
  );
  if (names.size === 0)
    throw new Error("calendar.rs lists no CalendarAlgorithm variant");
  return [...names].sort();
}

/**
 * Reads both files and returns the verdict; a part that cannot be fetched or parsed is
 * could-not-run on its own, so the other still reports.
 * @param {(url: string) => Promise<string>} fetchText  throws on a network or HTTP failure
 * @returns {Promise<SourcesVerdict>}
 */
export async function readSources(fetchText) {
  /** @param {string} url @param {(text: string) => string[]} parse @returns {Promise<SourcePart>} */
  const part = async (url, parse) => {
    try {
      return { status: "ran", values: parse(await fetchText(url)) };
    } catch (error) {
      return {
        status: "could-not-run",
        message: `${url}: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  };
  const [cldr, icu4x] = await Promise.all([
    part(CLDR_URL, parseCldrTypes),
    part(ICU4X_URL, parseIcu4xAlgorithms),
  ]);
  return sourcesVerdict(cldr, icu4x);
}

/** Letters and digits only, lower case: `JulianRevised` and `julian-revised` meet. @param {string} s */
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** ` (CORE-118, watch id \`julian\`)` for a watched id, else "". @param {string} id */
function storyNote(id) {
  const rows = WATCHED.filter((w) =>
    w.candidates.some((c) => norm(c) === norm(id)),
  );
  return rows.length === 0
    ? ""
    : ` (${rows.map((w) => `${w.story}, watch id \`${w.id}\``).join("; ")})`;
}

/**
 * Finding lines for one engine's probe.
 * @param {string} leg
 * @param {Probe} probe
 * @returns {string[]}
 */
export function engineLines(leg, probe) {
  /** @type {string[]} */
  const lines = [];
  const supported = probe.supported ?? [];
  for (const id of WATCHED_CANDIDATES) {
    const result = probe.candidates[id];
    const reasons = [];
    if (result?.from === "accepted") reasons.push("Temporal accepts it");
    if (supported.includes(id))
      reasons.push("`Intl.supportedValuesOf` lists it");
    if (result?.resolved === id)
      reasons.push("`Intl.DateTimeFormat` resolves it");
    if (reasons.length > 0) {
      lines.push(
        `\`${id}\` accepted by ${leg}: ${reasons.join("; ")}${storyNote(id)}`,
      );
    }
  }
  const known = new Set([...KNOWN_CLDR_TYPES, ...WATCHED_CANDIDATES]);
  for (const id of supported) {
    if (!known.has(id))
      lines.push(`New calendar id in ${leg}: \`${id}\`${storyNote(id)}`);
  }
  return lines;
}

/**
 * @param {string} name
 * @param {string} from  the file the list was read from
 * @param {string[]} read
 * @param {readonly string[]} known
 * @returns {string[]}
 */
function changeLines(name, from, read, known) {
  /** @param {string} verb @param {string[]} ids */
  const list = (verb, ids) =>
    ids.length === 0
      ? []
      : [`${verb} ${ids.map((id) => `\`${id}\`${storyNote(id)}`).join(", ")}`];
  const parts = [
    ...list(
      "added",
      read.filter((v) => !known.includes(v)),
    ),
    ...list(
      "removed",
      known.filter((v) => !read.includes(v)),
    ),
  ];
  return parts.length === 0
    ? []
    : [`${name} changed in ${from}: ${parts.join("; ")}`];
}

/**
 * Finding lines for the network reads. A part that did not run is left to `calendarIdReport`.
 * @param {SourcesVerdict} verdict
 * @returns {string[]}
 */
export function sourceLines(verdict) {
  return [
    ...(verdict.cldr.status === "ran"
      ? changeLines(
          "CLDR calendar types",
          "`common/bcp47/calendar.xml`",
          verdict.cldr.values,
          [...KNOWN_CLDR_TYPES, ...KNOWN_CLDR_ALIASES],
        )
      : []),
    ...(verdict.icu4x.status === "ran"
      ? changeLines(
          "ICU4X calendar algorithms",
          "`CalendarAlgorithm`",
          verdict.icu4x.values,
          KNOWN_ICU4X_ALGORITHMS,
        )
      : []),
  ];
}

/**
 * The whole report: the "Calendar ids" finding lines and the sources that did not run. A missing
 * verdict, a could-not-run verdict or a failed part is `failed`, never clean.
 * @param {Record<string, any>} verdicts  keyed by source
 * @param {readonly string[]} [sources]  the sources this run expects
 * @returns {Report}
 */
export function calendarIdReport(verdicts, sources = CALENDAR_ID_SOURCES) {
  /** @type {string[]} */
  const lines = [];
  /** @type {Report["failed"]} */
  const failed = [];
  for (const source of sources) {
    const verdict = verdicts[source] ?? null;
    if (verdict === null) {
      failed.push({
        source,
        message: "no verdict file: an earlier step or job failed",
      });
    } else if (verdict.status !== "ran") {
      failed.push({
        source,
        message: String(verdict.message ?? "could not run"),
      });
    } else if (source === SOURCES_SOURCE) {
      lines.push(...sourceLines(verdict));
      for (const [name, part] of [
        ["CLDR", verdict.cldr],
        ["ICU4X", verdict.icu4x],
      ]) {
        if (part?.status !== "ran") {
          failed.push({
            source: `${source} (${name})`,
            message: String(part?.message ?? "no result"),
          });
        }
      }
    } else if (!verdict.probe) {
      failed.push({ source, message: "the verdict has no probe" });
    } else {
      lines.push(
        ...engineLines(
          verdict.leg ?? source.slice("calendar-ids-".length),
          verdict.probe,
        ),
      );
    }
  }
  return { lines, failed };
}

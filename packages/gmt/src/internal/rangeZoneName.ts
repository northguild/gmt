import { cachedFormatter } from "./formatterCache";
import type { AcrossErasContext } from "./rangeHooks";
import { formatRangeChecked } from "./weekYearRange";
import { digitRuns, digitSetOf } from "./weekYearText";

/*
 * The zone name of a range read off stand-in dates in UTC (`rangeAddedText.ts`), shared by the range
 * halves of D25, D37 and D38: the engine's range names UTC, and the true instants' zone names are
 * written there. Range text alone is read, never range parts (defect D23).
 */

/** The zone name among a single date's parts, or `undefined`. */
function zoneOf(parts: Intl.DateTimeFormatPart[]): string | undefined {
  return parts.find((part) => part.type === "timeZoneName")?.value;
}

/**
 * A zone five hours east of UTC: an instant five hours earlier shows the same wall-clock time there.
 */
const PROBE_ZONE = "Etc/GMT-5";
const PROBE_OFFSET_MS = 5 * 3_600_000;

/**
 * One way the engine names a zone: the stand-in's name, the true instants', and the probe zone's.
 */
type ZoneForm = () => readonly (string | undefined)[];

/**
 * The ways the engine may name a zone in a range. A range can write a name the same options do not
 * write for one date (`el` buddhist writes the long name for an hour alone, and `UTC` in a range),
 * so the Gregorian and the shorter forms are read too.
 */
function zoneForms(
  context: AcrossErasContext,
  width: NonNullable<Intl.DateTimeFormatOptions["timeZoneName"]>,
  movedMs: number,
  a: number,
  b: number,
): ZoneForm[] {
  const { resolved, twin, parts } = context;
  const { locale, calendar, numberingSystem, timeZone } = resolved;
  const probeMs = movedMs - PROBE_OFFSET_MS;
  const shorter =
    width === "longGeneric" || width === "longOffset"
      ? (`short${width.slice(4)}` as "shortGeneric" | "shortOffset")
      : "short";
  const timeOnly =
    (own: string, timeZoneName: typeof width) => (): (string | undefined)[] =>
      (
        [
          ["UTC", movedMs],
          [timeZone, a],
          [timeZone, b],
          [PROBE_ZONE, probeMs],
        ] as const
      ).map(([zone, ms]) =>
        zoneOf(
          cachedFormatter("DateTimeFormat", locale, {
            calendar: own,
            numberingSystem,
            timeZone: zone,
            hour: "numeric",
            timeZoneName,
          }).formatToParts(ms),
        ),
      );
  return [
    () => [
      zoneOf(twin().formatToParts(movedMs)),
      zoneOf(parts(a)),
      zoneOf(parts(b)),
      zoneOf(probeFormatter(context).formatToParts(probeMs)),
    ],
    ...[calendar, "gregory"].flatMap((own) => [
      timeOnly(own, width),
      timeOnly(own, shorter),
    ]),
  ];
}

/** What `probe` holds where `text` holds `name`, when they differ there and nowhere else. */
function nameInProbe(text: string, probe: string, name: string): string | null {
  const pieces = text.split(name);
  const gaps = pieces.length - 1;
  const length = (probe.length - pieces.join("").length) / gaps;
  const from = pieces[0]!.length;
  const other = probe.slice(from, from + length);
  return gaps > 0 && pieces.join(other) === probe ? other : null;
}

/** The zone name style a range writes, or `undefined` when its options name no zone. */
function zoneWidth({
  timeZoneName,
  timeStyle,
}: Intl.DateTimeFormatOptions): Intl.DateTimeFormatOptions["timeZoneName"] {
  if (timeZoneName !== undefined) return timeZoneName;
  if (timeStyle === "full") return "long";
  return timeStyle === "long" ? "short" : undefined;
}

/** The options of the stand-ins' range in the probe zone. */
function probeFormatter({ options, resolved }: AcrossErasContext) {
  return cachedFormatter("DateTimeFormat", resolved.locale, {
    ...options,
    timeZone: PROBE_ZONE,
    calendar: resolved.calendar,
    numberingSystem: resolved.numberingSystem,
  });
}

/** The stand-ins' range in UTC, and the same wall-clock times' range in the probe zone. */
function rangeAndProbe(
  context: AcrossErasContext,
  [x, y]: readonly [number, number],
): readonly [string, string] | null {
  const { options, twin } = context;
  const text = formatRangeChecked(
    twin(),
    { ...options, timeZone: "UTC" },
    x,
    y,
  );
  const probe = formatRangeChecked(
    probeFormatter(context),
    { ...options, timeZone: PROBE_ZONE },
    x - PROBE_OFFSET_MS,
    y - PROBE_OFFSET_MS,
  );
  return text === null || probe === null ? null : [text, probe];
}

/**
 * The names the engine writes in the stand-ins' range for UTC and for the two true instants. A form
 * counts when its UTC name accounts for every difference from the same range in another zone. The
 * form the engine wrote there also names that zone as the range does (short and long names of UTC
 * can both be "UTC"); else the longest name wins. `[]` when the range names no zone, `null` when it
 * names one that no form reads.
 */
function zoneNames(
  context: AcrossErasContext,
  standMs: readonly [number, number],
  a: number,
  b: number,
): readonly string[] | null {
  const width = zoneWidth(context.options);
  if (width === undefined) return [];
  const ranges = rangeAndProbe(context, standMs);
  if (ranges === null) return null;
  const [text, probe] = ranges;
  if (text === probe) return [];
  const found = zoneForms(context, width, standMs[0], a, b)
    .flatMap((form) => {
      const [moved, first, last, probed] = form();
      const written =
        moved === undefined ? null : nameInProbe(text, probe, moved);
      return written === null
        ? []
        : [{ moved: moved!, first, last, engines: written === probed }];
    })
    .toSorted(
      (one, two) =>
        Number(two.engines) - Number(one.engines) ||
        two.moved.length - one.moved.length,
    )[0];
  if (found === undefined) return null;
  const { moved, first, last } = found;
  return [moved, first ?? moved, last ?? moved];
}

/**
 * Whether the stand-ins' range prints one value: the text of the start as a range with itself
 * (ECMA-402 PartitionDateTimeRangePattern: no field differs, so the start alone is formatted).
 */
function printsOnce(
  { options, twin }: AcrossErasContext,
  [x, y]: readonly [number, number],
): boolean {
  const utc = { ...options, timeZone: "UTC" };
  return (
    formatRangeChecked(twin(), utc, x, y) ===
    formatRangeChecked(twin(), utc, x, x)
  );
}

const HOUR_MS = 3_600_000;

/** Ways to change a stand-in's end that leave the range's layout as it is, likeliest first. */
const END_STEPS = [HOUR_MS, -HOUR_MS, 24 * HOUR_MS, -24 * HOUR_MS];

/**
 * Whether the range writes the end's time or date after the zone name it writes once: an engine
 * formats what precedes the first repeated field from the start and the rest from the end, so
 * such a name is the start's (`zh` "GMT-5 01–04", against `vi` "01h-03h EDT 3"). Found by moving
 * the end and seeing where the text first changes.
 */
function endFollows(
  { options, resolved, twin }: AcrossErasContext,
  name: string,
  [x, y]: readonly [number, number],
): boolean {
  const utc = { ...options, timeZone: "UTC" };
  const digits = digitSetOf(resolved.numberingSystem);
  const layout = (value: string): string =>
    digitRuns(value, digits).reduceRight(
      (out, run) => out.slice(0, run.start) + out.slice(run.end),
      value,
    );
  // The stand-ins' own range, not the caller's text, whose years are written over.
  const text = formatRangeChecked(twin(), utc, x, y);
  if (text === null) return false;
  const moved = END_STEPS.map((step) =>
    formatRangeChecked(twin(), utc, x, y + step),
  ).filter((other) => other !== null && other !== text) as string[];
  const other =
    moved.find((value) => layout(value) === layout(text)) ?? moved[0];
  if (other === undefined) return false;
  let same = 0;
  while (same < text.length && text[same] === other[same]) same++;
  return same > text.indexOf(name);
}

/**
 * The text of a range formatted in UTC with its zone name written as the true instants' one. A
 * range that prints one value takes the start's name: no zone name is compared, so the start
 * alone is formatted. Otherwise a range that names two zones names them in order, and one that
 * names a shared zone once takes the end's, or the start's when the end is written after it.
 *
 * @param context the wrapper's formatter state
 * @param text the range of the UTC stand-ins
 * @param standMs the stand-in instants
 * @param a the true start in epoch milliseconds
 * @param b the true end in epoch milliseconds
 * @returns the text, unchanged when it names no zone, or `null` when its zone name cannot be read
 *
 * @example writeZone(context, "10:00 – 11:00 AM UTC", standMs, a, b) // "10:00 – 11:00 AM EDT"
 */
export function writeZone(
  context: AcrossErasContext,
  text: string,
  standMs: readonly [number, number],
  a: number,
  b: number,
): string | null {
  const names = zoneNames(context, standMs, a, b);
  if (names === null) return null;
  const [moved, first, last] = names as [string?, string?, string?];
  if (moved === undefined) return text;
  const pieces = text.split(moved);
  if (first !== last && printsOnce(context, standMs)) {
    return pieces.join(first);
  }
  if (pieces.length === 2) {
    const start = first !== last && endFollows(context, moved, standMs);
    return pieces.join(start ? first : last);
  }
  return pieces
    .map((piece, index) =>
      index === 0 ? piece : (index === 1 ? first : last) + piece,
    )
    .join("");
}

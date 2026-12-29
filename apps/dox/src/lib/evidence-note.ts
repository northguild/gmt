/**
 * What the "Checked against" list under a calendar tool says, read from `data/calendar-facts.ts`.
 * The page's `EvidenceNote.astro` and its `.md` twin (`lib/mdx-jsx.ts`) both print this.
 */
import { CALENDAR_FACTS, type CalendarFactId } from "~/data/calendar-facts";
import type { CalendarReference } from "~/data/calendar-references";
import {
  CALENDRICAL_CALENDARS,
  CALENDRICAL_OUTSIDE_REGISTRY,
} from "./calendrical-calendars";
import { LUNISOLAR_CALENDARS, TEMPORAL_CALENDARS } from "./calendar-systems";
import { rangeSentence } from "./calendar-range";

export const EVIDENCE_TITLE = "Checked against";

/** Said of a calendar GMT computes itself and compared with no published table. */
const COMPUTED_ONLY = "Computed by rule; no published table was opened.";

/** Said after a calendar's sources: who keeps what. The guide section has the links. */
const NOTES: Partial<Record<CalendarFactId, string>> = {
  zoroastrian:
    "Many Parsis keep Shahenshahi. Kadmi began with a group in and around Surat that took up the count then used in Iran, in 1745 or 1746 (sources differ), and some in Yazd keep it. Fasli dates from 1906 in Bombay and gained ground in Iran after 1930. A family or community may differ, so ask.",
};

interface EvidenceEntry {
  readonly name: string;
  readonly sources: readonly CalendarReference[];
  /** Said after the sources: a calendar's note, or that none was opened. */
  readonly computed: string;
  /** The days it has, or `""` for a calendar with a date on every day. */
  readonly range: string;
}

const NAMES = new Map<string, string>(
  [
    ...TEMPORAL_CALENDARS,
    ...CALENDRICAL_CALENDARS,
    ...Object.entries(CALENDRICAL_OUTSIDE_REGISTRY).map(([id, label]) => ({
      id,
      label,
    })),
  ].map(({ id, label }) => [id, label]),
);

/** Temporal computes these, except the two lunisolar ones GMT computes itself. */
const FROM_TEMPORAL = new Set<string>(
  TEMPORAL_CALENDARS.map(({ id }) => id).filter(
    (id) => !(LUNISOLAR_CALENDARS as readonly string[]).includes(id),
  ),
);

function rangeOf(id: CalendarFactId): string {
  const { range, outside, rangeNote } = CALENDAR_FACTS[id];
  if (range === "all") return "";
  const said =
    outside === undefined
      ? rangeSentence(range.first, range.last)
      : `The Intl standard defines it from ${range.first} to ${range.last}. Outside those years it still gives a date, by an approximation.`;
  return rangeNote === undefined ? said : `${said} ${rangeNote}`;
}

/** One entry for each calendar of `ids` that has something to say, in the order asked. */
export function evidenceEntries(
  ids: readonly CalendarFactId[],
): EvidenceEntry[] {
  return ids
    .map((id) => {
      const name = NAMES.get(id);
      if (name === undefined) throw new Error(`No calendar is called ${id}`);
      const sources = CALENDAR_FACTS[id].references;
      return {
        name,
        sources,
        computed:
          NOTES[id] ??
          (sources.length === 0 && !FROM_TEMPORAL.has(id) ? COMPUTED_ONLY : ""),
        range: rangeOf(id),
      };
    })
    .filter((e) => e.sources.length > 0 || e.computed || e.range);
}

/** The `calendars` attribute of `<EvidenceNote>`: ids with spaces between them. */
export const evidenceIds = (calendars: string): CalendarFactId[] =>
  calendars.split(/\s+/).filter(Boolean) as CalendarFactId[];

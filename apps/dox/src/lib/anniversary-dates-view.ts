/**
 * What an anniversary tool shows, from its facts: the first year's plates, the dates one to four
 * years later and where they land. Kit builders only; no library call.
 */
import type { variantPlates } from "~/widgets/families/calendrical/variant-plates";
import { SIGNAL_TEXT } from "~/widgets/families/holiday/signal-plates";
import type { LaterRow, YearsFacts } from "./anniversary-dates";
import { NO_DATE } from "./calendrical-text";

type Plates = ReturnType<typeof variantPlates>;
type Frame = Parameters<Plates["frame"]>[0];

interface AnniversaryViewConfig<D> {
  /** The ISO date plates, one per variant. */
  plates: Plates;
  /** A calendar date as text. */
  dateText(date: D): string;
  /** The line under the first year's plates, from their ISO dates; a tool with one variant and
   *  its own `platesOf` has none. */
  isoLine?(isos: readonly string[]): string;
  /** What the pairs under the later plates are. */
  landingLine: string;
}

/** An ISO date over its weekday, or the muted "no date", which is a correct answer. */
const dated = (iso: string, weekday: string) =>
  iso === ""
    ? { top: NO_DATE, bottom: NO_DATE, state: "muted" as const }
    : { top: iso, bottom: weekday, state: "live" as const };

const EMPTY: Omit<Frame, "plates"> = { line: "", lineSamples: [] };

/** The first of the eight years' dates that every variant gives. */
export function sharedDate(facts: YearsFacts | null): string | undefined {
  const [first, ...rest] = facts?.isos ?? [];
  return first?.find(
    (iso, at) => iso !== "" && rest.every((list) => list[at] === iso),
  );
}

export function anniversaryView<D>(config: AnniversaryViewConfig<D>) {
  /** The frame for no reading: a dash before the library has read, NO SIGNAL for refused text. */
  const unread = (loaded: boolean): Frame =>
    loaded
      ? config.plates.uniform(SIGNAL_TEXT, "signal")
      : config.plates.uniform("–", "muted");

  return {
    /** The first year's plates. `loaded` says the library has been asked. */
    platesOf(facts: YearsFacts | null, loaded: boolean): Frame {
      if (facts === null) return unread(loaded);
      const isos = facts.isos.map((list) => list[0]!);
      return {
        ...(new Set(isos).size > 1 ? { differs: "both" as const } : {}),
        plates: isos.map((iso, i) => dated(iso, facts.weekdays[i]![0]!)),
        line: config.isoLine?.(isos) ?? "",
      };
    },

    /** The dates one to four years later, each from its own variant's date. */
    laterPlatesOf<V extends string>(
      rows: readonly LaterRow<V, D>[] | null,
      loaded: boolean,
    ): Frame {
      if (rows === null) return { ...unread(loaded), ...EMPTY };
      return {
        ...EMPTY,
        ...(new Set(rows.map((row) => row.end)).size > 1
          ? { differs: "both" as const }
          : {}),
        plates: rows.map((row) => dated(row.end, row.weekday)),
      };
    },

    /** The calendar date each later date lands on, pinned over the duration. */
    landingOf<V extends string>(
      rows: readonly LaterRow<V, D>[] | null,
      loaded: boolean,
    ): Frame {
      const line = {
        line: config.landingLine,
        lineSamples: [config.landingLine],
      };
      if (rows === null) return { ...unread(loaded), ...line };
      return {
        ...line,
        plates: rows.map((row) =>
          row.landing === null
            ? { top: NO_DATE, bottom: NO_DATE, state: "muted" as const }
            : {
                top: config.dateText(row.landing),
                bottom: row.duration,
                state: "live" as const,
              },
        ),
      };
    },
  };
}

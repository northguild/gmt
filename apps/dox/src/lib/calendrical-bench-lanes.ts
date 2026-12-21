/**
 * The Calendrical Arithmetic Bench's lanes: one per row (ISO first, then each calendar of the
 * registry), each a span from the start date to that row's result on a shared axis of days.
 *
 * Pure. Positions come from the library's `diffDate(start, date, "days")`, so the module holds no
 * month length and no leap rule. A row whose result differs from ISO is hatched; a row with no
 * date for the sum is the library's own "no date": a dotted point on the start, never a gap and
 * never NO SIGNAL.
 */
import { html, type SafeHtml } from "~/widgets/builders";
import { tick } from "~/widgets/builders/timeline";
import type {
  LaneMark,
  LaneSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import { NO_DATE_TEXT } from "./calendar-converter";
import { CALENDRICAL_CALENDARS } from "./calendrical-calendars";
import { unitsText, type BenchInput, type BenchRow } from "./calendrical-bench";
import { ISO_LANE_LABEL, ISO_ROW } from "./calendrical-converter-strip";
import type { CalendricalLib } from "./calendrical-lib";

/** The rows the lanes name, in order: ISO, then the registry's. */
export const BENCH_ROWS: readonly { row: string; label: string }[] = [
  { row: ISO_ROW, label: ISO_LANE_LABEL },
  ...CALENDRICAL_CALENDARS.map(({ id, label }) => ({ row: id, label })),
];

interface BenchLanes {
  lanes: LaneSpec[];
  axis: SafeHtml;
}

/** The lanes with no marks: the page drawn before the library, or a start it refused. */
export function emptyLanes(): BenchLanes {
  return {
    lanes: BENCH_ROWS.map(({ row, label }) => ({
      row,
      label,
      marks: [],
      values: [],
    })),
    axis: html``,
  };
}

const SERIES = [2, 3, 4] as const;

export function benchLanes(
  lib: CalendricalLib,
  input: BenchInput,
  rows: readonly BenchRow[],
): BenchLanes {
  const days = (date: string): number | null => {
    const n = lib.plain.diffDate(input.start, date, "days");
    return typeof n === "number" ? n : null;
  };
  const offsets = rows.map((r) =>
    r.result.result === "" ? null : days(r.result.result),
  );
  const present = [0, ...offsets.filter((o): o is number => o !== null)];
  const lo = Math.min(...present);
  const hi = Math.max(...present);
  const pad = Math.max(1, Math.round((hi - lo) * 0.1));
  const width = hi - lo + 2 * pad;
  const at = (offset: number): number => (offset - lo + pad) / width;

  const lanes = rows.map((r, i): LaneSpec => {
    const label = BENCH_ROWS[i]!.label;
    const offset = offsets[i] ?? null;
    const series = i === 0 ? 1 : SERIES[(i - 1) % SERIES.length]!;
    const start: LaneMark = {
      label: `Start, ${input.start}`,
      at: at(0),
      series,
    };
    if (offset === null) {
      return {
        row: r.row,
        label,
        marks: [
          { ...start, label: `${NO_DATE_TEXT} for this sum`, empty: true },
        ],
        values: [{ text: NO_DATE_TEXT, at: at(0), from: true }],
      };
    }
    const text = `${unitsText(input)} → ${r.result.result}`;
    return {
      row: r.row,
      label,
      marks: [
        ...(offset === 0
          ? []
          : [
              {
                label: `From ${input.start} to ${r.result.result}`,
                at: at(Math.min(0, offset)),
                span: Math.abs(offset) / width,
                series,
                pattern: r.vsIso === "differs" ? "hatch" : "solid",
              } satisfies LaneMark,
            ]),
        start,
        {
          label: `Result, ${r.result.result}`,
          at: at(offset),
          series,
          emphasis: true,
        },
      ],
      values: [{ text, at: at(offset / 2), from: true }],
    };
  });

  const ends = rows.flatMap((r, i) => {
    const offset = offsets[i] ?? null;
    return offset === null ? [] : [{ offset, date: r.result.result }];
  });
  ends.push({ offset: 0, date: input.start });
  ends.sort((a, b) => a.offset - b.offset);
  const first = ends[0]!;
  const last = ends[ends.length - 1]!;
  return {
    lanes,
    axis: html`${tick({ at: at(first.offset), label: first.date })}${
      last.offset === first.offset
        ? ""
        : tick({ at: at(last.offset), label: last.date, end: true })
    }`,
  };
}

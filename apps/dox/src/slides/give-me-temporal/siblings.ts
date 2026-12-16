/**
 * The `familiar` slide's matrix: GMT's parallel siblings. Every kind of time has the same three
 * jobs under one naming rule, `<family><Kind>`: `add`, `diff` and `startOf`, then `Date`, `Time`,
 * `DateTime`, `Zoned`, `Utc` or `Unix`. Each row is one kind with an input written the way that
 * kind is written; each cell is one call on it, run at build time so the value shown is the one
 * the library gives (`callGmt`). A call a kind's function would reject comes back empty and fails
 * the build, so the matrix can only show answers.
 */
import { callGmt, callText, isSentinel } from "~/lib/slides/gmt-call";

export const FAMILIES = ["add", "diff", "startOf"] as const;
export type Family = (typeof FAMILIES)[number];

/** The kinds, in the order the matrix lists them. */
export const KINDS = [
  "Date",
  "Time",
  "DateTime",
  "Zoned",
  "Utc",
  "Unix",
] as const;
export type Kind = (typeof KINDS)[number];

interface Calls {
  /** The row's input as written, shown under its kind. */
  input: string;
  /** The barrel the kind's functions live in. */
  module: string;
  add: { args: readonly unknown[]; unit: string };
  diff: { args: readonly unknown[]; unit: string };
  startOf: { args: readonly unknown[]; unit: string };
}

const HELSINKI = "[Europe/Helsinki]";
const UNIX = 1801233000000;

/** One row's calls: the same three jobs, with arguments in the kind's own format. */
const CALLS: Readonly<Record<Kind, Calls>> = {
  Date: {
    input: "2027-01-31",
    module: "plain/calculate",
    add: { args: ["2027-01-31", { months: 1 }], unit: "+1 month" },
    diff: { args: ["2027-01-01", "2027-03-28", "days"], unit: "days" },
    startOf: { args: ["2027-03-28", "month"], unit: "month" },
  },
  Time: {
    input: "14:30",
    module: "plain/calculate",
    add: { args: ["14:30", { hours: 1 }], unit: "+1 hour" },
    diff: { args: ["14:30", "18:15", "minutes"], unit: "minutes" },
    startOf: { args: ["14:30", "hour"], unit: "hour" },
  },
  DateTime: {
    input: "2027-01-31T14:30",
    module: "plain/calculate",
    add: { args: ["2027-01-31T14:30", { months: 1 }], unit: "+1 month" },
    diff: {
      args: ["2027-01-31T14:30", "2027-03-28T09:00", "days"],
      unit: "days",
    },
    startOf: { args: ["2027-01-31T14:30", "month"], unit: "month" },
  },
  Zoned: {
    input: `2027-03-28T01:30${HELSINKI}`,
    module: "zoned/calculate",
    add: {
      args: [`2027-03-28T01:30${HELSINKI}`, { hours: 2 }],
      unit: "+2 hours",
    },
    diff: {
      args: [
        `2027-03-28T01:30${HELSINKI}`,
        `2027-03-29T01:30${HELSINKI}`,
        "hours",
      ],
      unit: "hours",
    },
    startOf: { args: [`2027-03-28T01:30${HELSINKI}`, "day"], unit: "day" },
  },
  Utc: {
    input: "2027-01-31T14:30:00Z",
    module: "utc/calculate",
    add: { args: ["2027-01-31T14:30:00Z", { months: 1 }], unit: "+1 month" },
    diff: {
      args: ["2027-01-31T14:30:00Z", "2027-03-28T09:00:00Z", "days"],
      unit: "days",
    },
    startOf: { args: ["2027-01-31T14:30:00Z", "month"], unit: "month" },
  },
  Unix: {
    input: String(UNIX),
    module: "unix/calculate",
    add: { args: [UNIX, { days: 1 }], unit: "+1 day" },
    diff: { args: [UNIX, UNIX + 3 * 86_400_000, "days"], unit: "days" },
    startOf: { args: [UNIX, "day"], unit: "day" },
  },
};

interface SiblingCell {
  family: Family;
  /** The function's name, `addDate`. */
  name: string;
  /** What it gave, as text. */
  result: string;
  /** The whole call, for the cell's hover text. */
  call: string;
}

interface SiblingRow {
  kind: Kind;
  /** The hue step the row's colour takes, 0 to 5. */
  index: number;
  input: string;
  cells: readonly SiblingCell[];
}

/** Every row of the matrix with its three calls run. */
export async function siblingRows(): Promise<SiblingRow[]> {
  return Promise.all(
    KINDS.map(async (kind, index) => {
      const row = CALLS[kind];
      const cells = await Promise.all(
        FAMILIES.map(async (family): Promise<SiblingCell> => {
          const name = `${family}${kind}`;
          const { args } = row[family];
          const value = await callGmt(row.module, name, args);
          if (isSentinel(value))
            throw new Error(
              `${name} gave no value for ${JSON.stringify(args)}`,
            );
          const unit = row[family].unit;
          const text = String(value);
          return {
            family,
            name,
            result: family === "diff" ? `${text} ${unit}` : text,
            call: callText(name, args),
          };
        }),
      );
      return { kind, index, input: row.input, cells };
    }),
  );
}

/**
 * A value's pieces, split only where a line may break: before a zone's `[`, before an offset, and
 * between a date and its time at `T`. Never inside a date or a time, so a narrow cell wraps by
 * meaning and not by letters.
 */
export function breakPieces(value: string): string[] {
  return value.split(/(?=\[)|(?=[+-]\d\d:\d\d(?:\[|$))|(?<=\d)(?=T\d)/);
}

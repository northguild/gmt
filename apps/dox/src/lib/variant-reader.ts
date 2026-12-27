/**
 * Reads and builds one date under every variant of a computed calendar. No variant is preferred:
 * each is asked, and the answers are compared as texts. The library judges the text and the range,
 * so this holds no month length, leap test or year offset. Each calendar binds it once. No DOM.
 */
import type { Call } from "./calendrical-text";
import { literal } from "./literal";
import type { Overflow } from "./overflow-choices";

export type { Call };

/** How one variant's answer stands beside the other two. */
export type Standing = "agree" | "alone" | "three";

/** The fields a date is named by. */
interface VariantDate {
  readonly year: number;
  readonly monthCode: string;
  readonly day: number;
}

/** A date as the tools write it: `1433 M09 8`. */
export const variantDateText = (date: VariantDate): string =>
  `${date.year} ${date.monthCode} ${date.day}`;

/** How each text stands among the others. An empty text is a text of its own. */
export function standingsOf(values: readonly string[]): readonly Standing[] {
  const distinct = new Set(values).size;
  return values.map((value) => {
    if (distinct === values.length) return "three";
    return values.indexOf(value) === values.lastIndexOf(value)
      ? "alone"
      : "agree";
  });
}

interface VariantRow<V, D> {
  readonly variant: V;
  readonly date: D;
}

interface BuiltVariant<V> {
  readonly variant: V;
  /** The ISO date, or `""` where this variant has no such day. */
  readonly iso: string;
  readonly call: Call;
}

type VariantReading<V, D> =
  | { kind: "refused"; calls: readonly Call[] }
  | {
      kind: "read";
      rows: readonly VariantRow<V, D>[];
      /** One per row, in the order of the variants. */
      standing: readonly Standing[];
      /** How many different dates the variants give. */
      answers: number;
      calls: readonly Call[];
    };

/** A library answer as a text, `""` for none, with the call that gave it. */
export interface Answered {
  readonly result: string;
  readonly call: Call;
}

/** A library function under its printed name. */
interface Named<F> {
  readonly name: string;
  readonly run: F;
}

interface VariantBinding<V extends string, D extends VariantDate, Lib> {
  readonly variants: readonly V[];
  /** Each variant as a sentence names it after "The": `1994 rule`, `Kadmi calendar`. */
  readonly labels: Readonly<Record<V, string>>;
  /** The two function names as a call prints them, and what the variants are called. */
  readonly names: {
    readonly convert: string;
    readonly build: string;
    readonly many: string;
  };
  readonly convert: (lib: Lib, iso: string, variant: V) => D | null;
  readonly build: (
    lib: Lib,
    year: number,
    monthCode: string,
    day: number,
    variant: V,
  ) => string;
  /** Adds years to a date; bind it for a tool that reads anniversaries. */
  readonly add?: Named<
    (
      lib: Lib,
      start: string,
      amount: { years: number },
      variant: V,
      options: { overflow: Overflow },
    ) => string
  >;
  /** The duration from one date to another, in years first. */
  readonly diff?: Named<
    (lib: Lib, start: string, end: string, unit: "years", variant: V) => string
  >;
}

export function variantReader<V extends string, D extends VariantDate, Lib>(
  set: VariantBinding<V, D, Lib>,
) {
  /** Every variant's answer, `null` where it has no date, each with its call. */
  const readEach = (lib: Lib, iso: string) =>
    set.variants.map((variant) => {
      const date = set.convert(lib, iso, variant);
      const call: Call = {
        call: `${set.names.convert}(${literal(iso)}, ${literal(variant)})`,
        result: date,
      };
      return { variant, date, call };
    });

  const readDay = (lib: Lib, iso: string): VariantReading<V, D> => {
    const answers = readEach(lib, iso);
    const calls = answers.map((answer) => answer.call);
    const rows = answers.flatMap(({ variant, date }) =>
      date === null ? [] : [{ variant, date }],
    );
    if (rows.length < answers.length) return { kind: "refused", calls };
    const texts = rows.map((row) => variantDateText(row.date));
    return {
      kind: "read",
      rows,
      standing: standingsOf(texts),
      answers: new Set(texts).size,
      calls,
    };
  };

  const buildDay = (
    lib: Lib,
    { year, monthCode, day }: VariantDate,
  ): readonly BuiltVariant<V>[] =>
    set.variants.map((variant) => {
      const iso = set.build(lib, year, monthCode, day, variant);
      const args = [year, monthCode, day, variant].map(literal).join(", ");
      return {
        variant,
        iso,
        call: { call: `${set.names.build}(${args})`, result: iso },
      };
    });

  /** Calls a bound function and prints the call from the arguments it was given. */
  const answered = <A extends readonly unknown[]>(
    named: Named<(lib: Lib, ...args: A) => string> | undefined,
    lib: Lib,
    ...args: A
  ): Answered => {
    if (named === undefined) {
      throw new Error(`The ${set.names.many} have no function bound here.`);
    }
    const result = named.run(lib, ...args);
    return {
      result,
      call: {
        call: `${named.name}(${args.map(literal).join(", ")})`,
        result,
      },
    };
  };

  /** `years` after `start` under one variant. */
  const addYears = (
    lib: Lib,
    start: string,
    years: number,
    variant: V,
    overflow: Overflow,
  ): Answered =>
    answered(set.add, lib, start, { years }, variant, { overflow });

  /** The duration from `start` to `end` under one variant. */
  const diffInYears = (
    lib: Lib,
    start: string,
    end: string,
    variant: V,
  ): Answered => answered(set.diff, lib, start, end, "years", variant);

  const agreeLine = (noun: string): string =>
    `All three ${set.names.many} give this ${noun}.`;
  const aloneLine = (variant: V, noun: string): string =>
    `The ${set.labels[variant]} gives another ${noun}.`;
  const threeLine = (noun: string): string =>
    `The three ${set.names.many} give three ${noun}s.`;

  /** The one sentence on how the answers compare, from the standings in the variants' order. */
  const line = (standing: readonly Standing[], noun: string): string => {
    const alone = standing.indexOf("alone");
    if (alone >= 0) return aloneLine(set.variants[alone]!, noun);
    return standing[0] === "three" ? threeLine(noun) : agreeLine(noun);
  };

  /** Every sentence `line` can say of `noun`, so a slot reserves the longest. */
  const lines = (noun: string): readonly string[] => [
    agreeLine(noun),
    ...set.variants.map((variant) => aloneLine(variant, noun)),
    threeLine(noun),
  ];

  return { readEach, readDay, buildDay, addYears, diffInYears, line, lines };
}

/**
 * The Calendrical Arithmetic Bench's choices, one list each, read by the controls, the chat schema
 * and the facts. A type-only import from the library: the module stays off the polyfill. A choice
 * the library has and a list lacks fails `astro check`, so no list is typed twice or goes stale.
 */
import type {
  DateDurationUnit,
  Overflow as MaybeOverflow,
} from "@northguild/gmt";

type Overflow = NonNullable<MaybeOverflow>;

export const BENCH_OPS = ["add", "subtract"] as const;
export type BenchOp = (typeof BENCH_OPS)[number];

/** The library's option names for `overflow`; `constrain` is its default. */
export const BENCH_OVERFLOWS = [
  "constrain",
  "reject",
] as const satisfies readonly Overflow[];
export type BenchOverflow = (typeof BENCH_OVERFLOWS)[number];

/** The duration fields, which are both the amounts a reader types and the units of the diff back. */
export const BENCH_UNITS = [
  "years",
  "months",
  "weeks",
  "days",
] as const satisfies readonly DateDurationUnit[];
export type BenchUnit = (typeof BENCH_UNITS)[number];

type Missing<List extends string, All extends string> = Exclude<All, List>;
type ListsAreComplete = [
  Missing<(typeof BENCH_OVERFLOWS)[number], Overflow>,
  Missing<(typeof BENCH_UNITS)[number], DateDurationUnit>,
] extends [never, never]
  ? true
  : false;
/** Fails to compile when a list above misses a member of its library type. */
const _listsAreComplete: ListsAreComplete = true;
void _listsAreComplete;

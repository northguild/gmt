/**
 * What every calendar tool that probes the library shares: a field's text as a number, a library
 * call as printed, and the search for the last value a predicate accepts. No calendar is named
 * here.
 */
import type { CalendricalCall } from "./calendrical-adapter-types";
import { literal } from "./literal";

type NumberText =
  | { kind: "blank" }
  | { kind: "not-a-number" }
  | { kind: "number"; value: number };

/** A number typed in a field. A fraction passes: the library judges it. */
export function numberOf(text: string): NumberText {
  if (text === "") return { kind: "blank" };
  // `+ 0` turns -0 into 0, so the call passes the number it prints.
  return /^-?\d+(\.\d+)?$/.test(text)
    ? { kind: "number", value: Number(text) + 0 }
    : { kind: "not-a-number" };
}

/** A call as source and what it returned. */
export const printedCall = (
  name: string,
  args: readonly unknown[],
  result: unknown,
): CalendricalCall => ({
  call: `${name}(${args.map(literal).join(", ")})`,
  result: typeof result === "string" ? result : literal(result),
});

/** Runs a call that builds an ISO date, `""` for none, and prints it from the same arguments. */
export function builtDate<A extends readonly unknown[]>(
  name: string,
  run: (...args: A) => string,
  ...args: A
): { date: string; call: string } {
  const date = run(...args);
  return { date, call: printedCall(name, args, date).call };
}

/**
 * The bisection behind `edge`, one test at a time, for a caller that must give the page a turn
 * between tests. It yields each integer to test and takes back whether it is refused; it returns
 * the first integer in `[accepted, limit]` (either direction) that is refused, less one.
 */
export function* edgeSteps(
  accepted: number,
  limit: number,
): Generator<number, number, boolean> {
  let good = accepted;
  let bad = limit;
  while (Math.abs(bad - good) > 1) {
    const mid = good + Math.trunc((bad - good) / 2);
    if (yield mid) bad = mid;
    else good = mid;
  }
  return good;
}

/** The first integer in `[accepted, limit]` (either direction) the predicate refuses, less one. */
export function edge(
  accepted: number,
  limit: number,
  refused: (n: number) => boolean,
): number {
  const search = edgeSteps(accepted, limit);
  let step = search.next();
  while (!step.done) step = search.next(refused(step.value));
  return step.value;
}

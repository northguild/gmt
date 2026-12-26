/**
 * Runs a printed call again. A tool prints `name(args); // result`; this runs `name` on the real
 * functions with those arguments and compares the answer with what was printed, so a printed
 * line is never a story the widget tells about a call it did not make.
 */
import * as vietnamese from "@northguild/gmt/calendrical/vietnamese";
import * as zoroastrian from "@northguild/gmt/calendrical/zoroastrian";
import { diffDate, subtractDate } from "@northguild/gmt/plain/calculate";
import { formatDate } from "@northguild/gmt/plain/format";
import { lunarLib } from "./lunar-lib";

type Fn = (...args: unknown[]) => unknown;

const read = (text: string): unknown => new Function(`return (${text})`)();

const FUNCTIONS = {
  ...lunarLib.calendar,
  ...vietnamese,
  ...zoroastrian,
  diffDate,
  formatDate,
  subtractDate,
} as unknown as Record<string, Fn | undefined>;

/** The answer of the printed call, and the result printed beside it. */
export function rerunCall(line: string): { got: unknown; printed: unknown } {
  const [expression, result] = line.split("; // ");
  const name = expression!.slice(0, expression!.indexOf("("));
  const fn = FUNCTIONS[name];
  if (fn === undefined) throw new Error(`no function ${name}`);
  const args = read(`[${expression!.slice(name.length + 1, -1)}]`) as unknown[];
  return { got: fn(...args), printed: read(result!) };
}

/** Whether a call's answer is what was printed; a reading prints its fields as text. */
export function rerunMatches(line: string): boolean {
  const { got, printed } = rerunCall(line);
  if (typeof printed === "object" && printed !== null) {
    return Object.entries(printed).every(
      ([key, value]) => String((got as Record<string, unknown>)[key]) === value,
    );
  }
  return Object.is(got, printed);
}

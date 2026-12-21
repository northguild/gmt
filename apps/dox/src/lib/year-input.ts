/**
 * The year a slider tool opens on and the range its slider spans, shared by every tool with a
 * year control (`families/yearly/year-control.ts`). The reader's year comes from the polyfill's
 * `Temporal.Now`, and nothing else reads a clock here.
 */
import { Temporal } from "@northguild/gmt";

/** The slider spans the reader's year plus or minus this. */
const SLIDER_SPAN = 100;

/** A whole number as typed, with an optional minus sign. */
export const INTEGER = /^-?\d+$/;

/** The slider's ends from the reader's year; `span` is how far each end is from it. */
export function sliderRange(
  thisYear: number,
  span: number = SLIDER_SPAN,
): { min: number; max: number } {
  return { min: thisYear - span, max: thisYear + span };
}

/** The year the clock shows, for the slider only. */
export function readersYear(): number {
  return Temporal.Now.plainDateISO().year;
}

/** The date the clock shows, as an ISO date: the page a month tool opens on. */
export function readersDate(): string {
  return Temporal.Now.plainDateISO().toString();
}

/** The text typed as a number the library is asked about. Text that is no
 *  integer is `NaN`, which the library answers with `""`. */
export function yearNumber(text: string): number {
  return INTEGER.test(text.trim()) ? Number(text.trim()) : Number.NaN;
}

/** A whole number from a seed (a number or typed text) as text, or `null` when it is no integer. */
export function integerText(value: unknown): string | null {
  if (typeof value === "number") {
    return Number.isInteger(value) ? String(value) : null;
  }
  if (typeof value === "string" && INTEGER.test(value.trim())) {
    return String(Number(value.trim()));
  }
  return null;
}

/** A number or text from a seed kept as typed, so a link can carry what it was copied from. */
export const typedText = (value: unknown, fallback: string): string => {
  const whole = integerText(value);
  if (whole !== null) return whole;
  return typeof value === "string" && value.trim() !== "" ? value : fallback;
};

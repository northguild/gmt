/**
 * The two things a reader can ask of a calendar date that a later year lacks, as the tools word
 * them: the library's `overflow` option. No DOM.
 */
import type { Overflow as LibraryOverflow } from "@northguild/gmt";

export type Overflow = NonNullable<LibraryOverflow>;

export const OVERFLOW_CHOICES: readonly { value: Overflow; label: string }[] = [
  { value: "constrain", label: "Use the last day" },
  { value: "reject", label: "Give no date" },
];

export const overflowOf = (value: unknown, fallback: Overflow): Overflow =>
  OVERFLOW_CHOICES.find((o) => o.value === value)?.value ?? fallback;

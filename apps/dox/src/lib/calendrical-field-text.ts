/**
 * How a read field is written for a person. A field's `value` is the library's own, for the
 * printed call; a plate shows this text. Kept apart so the adapters can measure it.
 */

const REPEATED_DAY_TEXT: Readonly<Record<string, string>> = {
  first: "first of two",
  second: "second of two",
  null: "printed once",
};

/** The library's `repeatedDay` in words, `""` when the read has none. */
export const repeatedDayText = (value: string): string =>
  REPEATED_DAY_TEXT[value] ?? value;

/** The text a plate shows for one field of a read. */
export const fieldText = (field: { key: string; value: string }): string =>
  field.key === "repeatedDay" ? repeatedDayText(field.value) : field.value;

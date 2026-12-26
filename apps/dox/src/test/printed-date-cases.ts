/** What the tests of every printed date check share, with no DOM. */
import type { PrintedPreset, PrintedState } from "~/lib/printed-date-check";

export const printedState = (
  year: string,
  monthCode: string,
  day: string,
  date = "",
): PrintedState => ({ year, monthCode, day, date });

/** Each preset has its own id and its own pair, and none takes the custom entry's id. */
export function expectDistinctPresets(
  presets: readonly PrintedPreset[],
  customId: string,
): void {
  const distinct = (of: (p: PrintedPreset) => string) =>
    expect(new Set(presets.map(of)).size).toBe(presets.length);
  distinct((p) => p.id);
  distinct((p) => [p.year, p.monthCode, p.day, p.date].join(" "));
  expect(presets.map((p) => p.id)).not.toContain(customId);
}

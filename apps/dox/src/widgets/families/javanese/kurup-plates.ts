/**
 * The Javanese tools' plates: one large plate in a count's identity. The tool gives the value and
 * its widest samples. No date and no preset is held here. The row's size is the sheet beside it.
 */
import type { SignalPlate } from "~/widgets/families/holiday/signal-plates";
import { COUNT_IDENTITY, type JavaneseCount } from "./count-identity";

/** One count's large plate: its name, the pattern of its identity, the value and a line under it. */
export function countPlate(
  count: JavaneseCount,
  o: Pick<SignalPlate, "value" | "muted" | "line" | "samples" | "lineSamples">,
): SignalPlate {
  const { name, series, pattern } = COUNT_IDENTITY[count];
  return { caption: name, series, pattern, ...o };
}

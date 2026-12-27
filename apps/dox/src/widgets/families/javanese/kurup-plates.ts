/**
 * The Javanese tools' two plates, Asapon then Aboge: `variantPlates` bound to the counts. The tool
 * gives the two values of each plate and their widest samples; a count with no date says so once,
 * in muted words. No date and no preset is held here.
 */
import { KURUP_NAMES } from "~/data/javanese-names";
import { NO_DATE } from "~/lib/calendrical-text";
import { KURUPS } from "~/lib/javanese-reader";
import type { Ghost } from "~/widgets/builders/hold";
import type { HtmlValue } from "~/widgets/builders/html";
import {
  variantPlates,
  type VariantFrame,
} from "~/widgets/families/calendrical/variant-plates";
import { SIGNAL_TEXT } from "~/widgets/families/holiday/signal-plates";

/** What one plate shows where its count has a date. */
interface KurupValue {
  readonly top: HtmlValue;
  readonly bottom: HtmlValue;
}

export function javanesePlates(widest: {
  readonly top: readonly Ghost[];
  readonly bottom: readonly Ghost[];
  readonly lines: readonly string[];
}) {
  const plates = variantPlates({
    labels: KURUPS.map((kurup) => KURUP_NAMES[kurup]),
    topGhosts: [...widest.top, NO_DATE, SIGNAL_TEXT],
    bottomGhosts: [...widest.bottom, NO_DATE, SIGNAL_TEXT],
    lineSamples: widest.lines,
  });

  /** A frame from the values in the order of `KURUPS`; `null` is a count with no date. */
  const answered = (
    values: readonly (KurupValue | null)[],
    line = "",
  ): VariantFrame => ({
    plates: values.map((value) =>
      value === null
        ? { top: NO_DATE, bottom: "", state: "muted" }
        : { ...value, state: "live" },
    ),
    line,
  });

  return { ...plates, answered };
}

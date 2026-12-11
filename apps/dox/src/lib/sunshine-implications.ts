/**
 * The Sunshine Protection Act page's two sets of figures and the note that ends the software set,
 * for the page component and the Markdown twin. Both read the build's tz data, so both call this
 * one function (the facts are computed once per process).
 */
import { getToday } from "@northguild/gmt/plain/get";
import type { ImplicationFigure } from "../data/clock-change-figure";
import { sectionNote } from "../data/clock-change-implication-text";
import type { KeyPart } from "../data/clock-change-text";
import {
  generalFigures,
  softwareFigures,
} from "../data/sunshine-protection-act-figures";
import {
  US_IMPLICATIONS,
  implicationFacts,
} from "../data/sunshine-protection-act-implications";

export function sunshineImplications(): {
  general: ImplicationFigure[];
  software: ImplicationFigure[];
  note: KeyPart[];
} {
  const facts = implicationFacts(
    US_IMPLICATIONS,
    Number(getToday().slice(0, 4)),
  );
  return {
    general: generalFigures(facts),
    software: softwareFigures(facts),
    note: sectionNote(facts),
  };
}

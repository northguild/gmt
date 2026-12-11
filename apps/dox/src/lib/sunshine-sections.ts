/**
 * The two sections under the Sunshine Protection Act page's cards (DOX-G23): "If the clocks stop
 * changing" for anyone, and "What it changes for software". Each is a `keyPoints` section whose
 * wide panels sit under its cards: the general section stacks the state-by-state split and the tz
 * lag, the software section pages through six figures and ends on the note.
 *
 * Here, not in `mdx-jsx.ts` (which draws no CSS), and one function for the page component and the
 * tests, so both read the same markup. Only Node names its data versions.
 */
import {
  GENERAL_HEADING,
  SOFTWARE_HEADING,
  US_GENERAL,
  US_SOFTWARE,
} from "../data/sunshine-protection-act-guidance";
import { html, type SafeHtml } from "../widgets/builders/html";
import { figurePanels } from "../widgets/families/clockcheck/figure-panel";
import { keyPoints } from "../widgets/families/clockcheck/key-points";
import { stack } from "../widgets/families/clockcheck/stack";
import { sunshineImplications } from "./sunshine-implications";

export function sunshineSections(): SafeHtml {
  const { general, software, note } = sunshineImplications();
  return html`${stack(
    keyPoints("sunshine-general", US_GENERAL, GENERAL_HEADING, {
      layout: "tiles",
      after: figurePanels("sunshine-general-figures", general, {
        layout: "stack",
      }),
    }),
  )}${stack(
    keyPoints("sunshine-software", US_SOFTWARE, SOFTWARE_HEADING, {
      layout: "tiles",
      after: figurePanels("sunshine-software-figures", software, {
        layout: "pager",
        label: "Figures for software",
        note,
      }),
    }),
  )}`;
}

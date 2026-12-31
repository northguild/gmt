/**
 * The "Calls made" frame of a year tool: the calls the widget ran, copyable, in a frame that
 * holds as many lines as the widest reading prints, so the frame never resizes as the reader
 * types or drags.
 */
import {
  codeFrame,
  disclosure,
  html,
  section,
  type SafeHtml,
} from "../../builders";
import { grow } from "../../primitives/grow/grow";

/**
 * The frame for `text`, reserving `minLines` lines (the sizer text's line count). `sizer` is the
 * widest line, for a tool whose calls can all go: the frame then keeps its sideways scrollbar.
 */
export function callsFrame(
  text: string,
  minLines: number,
  sizer?: string,
): SafeHtml {
  return codeFrame({
    label: "Calls made",
    copyLabel: "Copy calls",
    copyText: text,
    code: html`${text}`,
    gate: "codeframe",
    minLines,
    ...(sizer === undefined ? {} : { sizer }),
  });
}

/**
 * The calls section of a calendrical tool: a heading and a disclosure holding the calls frame in
 * a slot (`<id("calls-slot")>`) that the mount fills.
 */
export function callsSection(
  id: (name: string) => string,
  slotClass: string,
  minLines: number,
  label = "Every call behind the lanes and the pages",
  /** The section's number follows the tool's sections. */
  heading = "3. The calls",
  /** For a tool whose frame starts with a sizer of its own. */
  frame = callsFrame("", minLines),
): SafeHtml {
  return section(
    { id: id("calls"), heading, level: 3 },
    disclosure({
      id: id("calls-toggle"),
      label,
      flow: true,
      children: grow(
        html`<div class="${slotClass}" id="${id("calls-slot")}">${frame}</div>`,
      ),
    }),
  );
}

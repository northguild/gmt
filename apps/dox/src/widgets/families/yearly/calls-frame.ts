/**
 * The "Calls made" frame of a year tool: the calls the widget ran, copyable, in a frame that
 * holds as many lines as the widest reading prints, so the frame never resizes as the reader
 * types or drags.
 */
import { codeFrame, html, type SafeHtml } from "../../builders";

/** The frame for `text`, reserving `minLines` lines (the sizer text's line count). */
export function callsFrame(text: string, minLines: number): SafeHtml {
  return codeFrame({
    label: "Calls made",
    copyLabel: "Copy calls",
    copyText: text,
    code: html`${text}`,
    gate: "codeframe",
    minLines,
  });
}

/**
 * The picked date of a Pawukon tool that draws dates in a calendar: its name between a step back
 * and a step on, one line under it and the tool's own body, beside the calendar where there is
 * room. The tool gives the words; this file holds no data.
 */
import { html, type SafeHtml } from "../../builders/html";
import { stepButton } from "../calendrical/month-stepper";
import styles from "./picked-panel.module.css";

/** The two lines that name the picked date; a blank line holds its height. */
export const pickedLines = (date: string, under: string): SafeHtml =>
  html`<p class="${styles.picked}">${date}</p>
    <p class="${styles.under}">${under || "\u00a0"}</p>`;

/**
 * `calendar` with the panel beside it. The panel takes the ids `back`, `forward`, `picked` (the
 * two lines) and `body.name`; a month stepper in the same tool owns `previous` and `next`.
 */
export function besidePickedPanel(o: {
  id: (local: string) => string;
  calendar: SafeHtml;
  previous: string;
  next: string;
  lines: SafeHtml;
  body: { name: string; className?: string; content: SafeHtml };
}): SafeHtml {
  return html`<div class="${styles.beside}">${o.calendar}<div class="${styles.pick}">${stepButton(
    { id: o.id("back"), name: "previous", label: o.previous },
  )}<div class="${styles.lines}" id="${o.id("picked")}">${o.lines}</div>${stepButton(
    { id: o.id("forward"), name: "next", label: o.next },
  )}<div class="${styles.body} ${o.body.className ?? ""}" id="${o.id(o.body.name)}">${o.body.content}</div></div></div>`;
}

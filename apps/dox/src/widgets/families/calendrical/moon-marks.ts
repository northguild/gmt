/**
 * moonMark: the four moon days as shapes, for a day cell, a key and a list. A half disc for the
 * waxing and waning days (lit on opposite sides), a full disc and a ring for the last day of the
 * month. The shape is decoration: the caller writes the word beside it or in a list.
 */
import { html, type SafeHtml } from "../../builders/html";
import styles from "./moon-marks.module.css";

export type MoonShape = "waxing" | "full" | "waning" | "new";

/** The shape of `shape`, filling the box it sits in. */
export const moonMark = (shape: MoonShape): SafeHtml =>
  html`<span class="${styles.moon}" data-moon="${shape}" aria-hidden="true"></span>`;

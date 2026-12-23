/**
 * quietNote: one standing sentence of a tool's small print, in dim text. It never changes, so it
 * moves nothing. The caller gives the text.
 */
import { html, type SafeHtml } from "../../builders/html";
import styles from "./quiet-note.module.css";

export const quietNote = (text: string): SafeHtml =>
  html`<p class="${styles.note}">${text}</p>`;

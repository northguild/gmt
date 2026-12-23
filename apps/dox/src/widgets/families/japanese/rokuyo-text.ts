/**
 * rokuyoText: a rokuyo name as the tools write it everywhere: the code, a space, then the
 * written name, marked as Japanese so a shared Han character takes its Japanese shape. System
 * fonts only; where a host has no Japanese face, the code beside it still answers.
 */
import type { Rokuyo } from "@northguild/gmt";
import { ROKUYO_NAMES } from "~/data/rokuyo-names";
import { html, type SafeHtml } from "~/widgets/builders/html";
import styles from "./rokuyo-text.module.css";

interface RokuyoTextOptions {
  /**
   * Show the written name only; the code stays in the accessible name. `"narrow"` does so only
   * while the nearest size container is under 5.5rem wide.
   */
  writtenOnly?: boolean | "narrow";
}

export function rokuyoText(code: Rokuyo, o: RokuyoTextOptions = {}): SafeHtml {
  const codeClass =
    o.writtenOnly === true
      ? "gmt-sr-only"
      : o.writtenOnly === "narrow"
        ? `${styles.code} ${styles.narrow}`
        : styles.code;
  return html`<span class="${styles.text}"
    ><span class="${codeClass}">${code}</span> <span class="${styles.written}" lang="ja"
      >${ROKUYO_NAMES[code]}</span
    ></span
  >`;
}

/**
 * correlationField: the text field a reader types a Maya correlation into.
 *
 * The correlation is the Julian Day Number of Long Count `0.0.0.0.0`, and scholars disagree on
 * it, so the field is never filled except by a preset or a link: no default and no hint text
 * that suggests one. It is a plain text input with no `inputmode`, so the minus sign is on every
 * keyboard. Its error slot is always laid out and holds the room of the longer text, so an error
 * appearing moves nothing. The label is the caller's ("Correlation", "Correlation A").
 */
import { field, hold, textInput, type SafeHtml } from "../../builders";
import { html } from "../../builders/html";
import styles from "./correlation-field.module.css";

export type CorrelationError = "none" | "not-a-number" | "refused";

const CORRELATION_ERRORS = {
  "not-a-number": "Not a number",
  refused: "⟨ NO SIGNAL — correlation refused ⟩",
} as const;

interface CorrelationFieldOptions {
  /** The input's id; the error slot's id derives from it. */
  id: string;
  label: string;
  /** What the input holds: a preset's or a link's, else empty. */
  value: string;
  gate?: string;
}

const errorId = (id: string) => `${id}-error`;

function slot(id: string): SafeHtml {
  return hold(
    html`<p class="${styles.error}" id="${errorId(id)}" data-error="none" aria-live="polite"></p>`,
    Object.values(CORRELATION_ERRORS),
    { ghostClass: styles.error! },
  );
}

export function correlationField(o: CorrelationFieldOptions): SafeHtml {
  return html`<div class="${styles.root}" data-correlation-field>${field({
    id: o.id,
    label: o.label,
    control: (ids) =>
      html`${textInput({
        id: ids.id,
        value: o.value,
        autocomplete: "off",
        spellcheck: false,
        describedBy: errorId(o.id),
        ...(o.gate === undefined ? {} : { gate: o.gate }),
      })}${slot(o.id)}`,
  })}</div>`;
}

/** Writes the error state into the slot `correlationField` made, and marks the input. */
export function paintCorrelationError(
  root: Element,
  error: CorrelationError,
): void {
  const slotEl = root.querySelector<HTMLElement>("[data-error]");
  const input = root.querySelector("input");
  if (slotEl === null || input === null) return;
  slotEl.setAttribute("data-error", error);
  const text = error === "none" ? "" : CORRELATION_ERRORS[error];
  if (slotEl.textContent !== text) slotEl.textContent = text;
  if (error === "none") input.removeAttribute("aria-invalid");
  else input.setAttribute("aria-invalid", "true");
}

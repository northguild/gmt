/**
 * checkedField: one control, its label, and the line under it that says what is wrong with its
 * value. The line keeps its box, so an error moves nothing. The control is a text field, or a
 * `select` when `options` are given.
 *
 * The caller lists every text the line can show, then paints one of them or `null`. An empty
 * field, a value that is not a number and a refused one mark the control invalid; `no-date` does
 * not, because the value may be a fair question that has no answer.
 */
import {
  field,
  hold,
  select,
  textInput,
  type Hint,
  type SafeHtml,
  type SelectOption,
} from "../../builders";
import { html } from "../../builders/html";
import styles from "./checked-field.module.css";

export interface CheckedError {
  code: "blank" | "not-a-number" | "refused" | "no-date";
  text: string;
}

interface CheckedFieldOptions {
  id: string;
  label: string;
  value: string;
  /** Every error the field can show. */
  errors: readonly CheckedError[];
  /** Draws a `select` of these in place of a text field. */
  options?: readonly SelectOption[];
  hint?: Hint;
  gate?: string;
  /** Written on the root as `data-field`, for the code that reads the control back. */
  name?: string;
  /** Written on the root as a bare `data-<mark>` attribute. */
  mark?: string;
}

const errorId = (id: string) => `${id}-error`;

/** The empty line, which keeps the box of the longest thing it can say. */
function slot(id: string, errors: readonly CheckedError[]): SafeHtml {
  return hold(
    html`<p class="${styles.error}" id="${errorId(id)}" data-error="none" aria-live="polite"></p>`,
    errors.map((error) => error.text),
    { ghostClass: styles.error! },
  );
}

export function checkedField(o: CheckedFieldOptions): SafeHtml {
  return html`<div class="${styles.root}"${o.name === undefined ? "" : html` data-field="${o.name}"`}${o.mark === undefined ? "" : html` data-${o.mark}`}>${field(
    {
      id: o.id,
      label: o.label,
      ...(o.hint === undefined ? {} : { hint: o.hint }),
      control: (ids) => {
        const describedBy = [ids.describedBy, errorId(o.id)]
          .filter((part) => part !== undefined)
          .join(" ");
        const gate = o.gate === undefined ? {} : { gate: o.gate };
        const control =
          o.options === undefined
            ? textInput({
                id: ids.id,
                value: o.value,
                autocomplete: "off",
                spellcheck: false,
                describedBy,
                ...gate,
              })
            : select({
                id: ids.id,
                options: o.options,
                value: o.value,
                describedBy,
                ...gate,
              });
        return html`${control}${slot(o.id, o.errors)}`;
      },
    },
  )}</div>`;
}

/** Writes the error into the line `checkedField` made, or clears it, and marks the control. */
export function paintCheckedField(
  root: Element,
  error: CheckedError | null,
): void {
  const line = root.querySelector<HTMLElement>("[data-error]");
  const control = root.querySelector("input, select");
  if (line === null || control === null) return;
  line.setAttribute("data-error", error?.code ?? "none");
  const text = error?.text ?? "";
  if (line.textContent !== text) line.textContent = text;
  if (error === null || error.code === "no-date") {
    control.removeAttribute("aria-invalid");
  } else {
    control.setAttribute("aria-invalid", "true");
  }
}

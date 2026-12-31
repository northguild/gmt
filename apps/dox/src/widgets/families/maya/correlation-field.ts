/**
 * correlationField: the text field a reader types a Maya correlation into. The reader writes any
 * whole number, so it takes no limits and no `inputmode`, and it has no placeholder: an example
 * value in it would read as a default. Its error slot is laid out while empty, so the field keeps
 * one height.
 */
import { signalText } from "~/lib/calendrical-text";
import type { SafeHtml } from "../../builders";
import {
  checkedField,
  paintCheckedField,
  type CheckedError,
} from "../calendrical/checked-field";

export type CorrelationError = "none" | "not-a-number" | "refused";

const CORRELATION_ERRORS = {
  "not-a-number": { code: "not-a-number", text: "Not a number" },
  refused: {
    code: "refused",
    text: signalText("correlation refused"),
  },
} as const satisfies Record<Exclude<CorrelationError, "none">, CheckedError>;

interface CorrelationFieldOptions {
  id: string;
  label: string;
  value: string;
  gate?: string;
}

export function correlationField(o: CorrelationFieldOptions): SafeHtml {
  return checkedField({
    ...o,
    errors: Object.values(CORRELATION_ERRORS),
    mark: "correlation-field",
  });
}

/** Writes the error state into the slot `correlationField` made, and marks the input. */
export function paintCorrelationError(
  root: Element,
  error: CorrelationError,
): void {
  paintCheckedField(root, error === "none" ? null : CORRELATION_ERRORS[error]);
}

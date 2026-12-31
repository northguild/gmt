/**
 * The text pieces of the holiday codecs (`holiday-codec.ts`): an observance policy as a short
 * line of tokens, and the escaping that keeps a rule line's fields apart.
 *
 * No gmt import (types only) and no DOM.
 */
import type { IsoWeekday, ObservancePolicy } from "@northguild/gmt";

const WEEKDAYS: readonly IsoWeekday[] = [1, 2, 3, 4, 5, 6, 7];

const POLICY_TOKEN = /^([1-7])(?:<([1-7])|>([1-7])|(w))$/;

/**
 * Policy text to a policy: space-separated tokens, `6<5` for
 * `{ 6: { previous: 5 } }`, `7>1` for `{ 7: { next: 1 } }` and `7w` for
 * `{ 7: "nextWorkingDay" }`. `""` is `{}`. `null` for any token it cannot
 * read, and for a weekday named twice.
 */
export function parsePolicyText(text: string): ObservancePolicy | null {
  const policy: ObservancePolicy = {};
  const trimmed = text.trim();
  if (trimmed === "") return policy;
  for (const token of trimmed.split(/\s+/)) {
    const match = POLICY_TOKEN.exec(token);
    if (match === null) return null;
    const weekday = Number(match[1]) as IsoWeekday;
    if (policy[weekday] !== undefined) return null;
    if (match[2] !== undefined) {
      policy[weekday] = { previous: Number(match[2]) as IsoWeekday };
    } else if (match[3] !== undefined) {
      policy[weekday] = { next: Number(match[3]) as IsoWeekday };
    } else {
      policy[weekday] = "nextWorkingDay";
    }
  }
  return policy;
}

/** A policy as text, tokens in ascending weekday order. `{}` is `""`. A shift
 *  of a shape the type does not allow is left out. */
export function formatPolicyText(policy: ObservancePolicy): string {
  const tokens: string[] = [];
  for (const weekday of WEEKDAYS) {
    const shift = policy[weekday];
    if (shift === undefined) continue;
    if (shift === "nextWorkingDay") {
      tokens.push(`${weekday}w`);
    } else if (typeof shift === "object" && shift !== null) {
      if ("previous" in shift) tokens.push(`${weekday}<${shift.previous}`);
      else if ("next" in shift) tokens.push(`${weekday}>${shift.next}`);
    }
  }
  return tokens.join(" ");
}

const ESCAPES: Readonly<Record<string, string>> = {
  "\\": "\\\\",
  ";": "\\;",
  ",": "\\,",
  "\n": "\\n",
  "\r": "\\r",
};

/** Text as a line's field: `\`, `;` and `,` (the escape and the two
 *  separators) take a `\` before them, and a line break is `\n` or `\r`. */
export function escapeField(text: string): string {
  return text.replace(/[\\;,\r\n]/g, (char) => ESCAPES[char]!);
}

/** A field as text: the inverse of `escapeField`. A `\` before any other
 *  character keeps that character, and a `\` at the end is kept. */
export function unescapeField(field: string): string {
  return field.replace(/\\([\s\S])/g, (_, char: string) =>
    char === "n" ? "\n" : char === "r" ? "\r" : char,
  );
}

/** `text` cut at each `separator` that no `\` escapes, the escapes kept. */
export function splitUnescaped(text: string, separator: string): string[] {
  const parts: string[] = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === "\\") i++;
    else if (text[i] === separator) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

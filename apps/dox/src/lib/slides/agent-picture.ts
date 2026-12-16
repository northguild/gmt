/**
 * The agents' answers as a picture (`AgentQuote` `part="picture"`): a row per agent with its code
 * size, its Helsinki answer cut short and one mark per machine zone. The grade is the owner's
 * `outcome` from the transcript and nothing computed here.
 */
import {
  agentLabel,
  zoneSpread,
  type AgentRunFile,
  type agentAnswers,
} from "./agent-quote";

/**
 * A thrown error cut to its type and the first few words of its message, without the parts a room
 * cannot use (a bracketed aside, a date, "in <zone>"): "Error: Non-existent local time 2027-03-28
 * 03:30 in Europe/Helsinki (likely a DST spring-forward gap)." reads "throws Error: non-existent
 * local time 03:30". The full text stays on the chip's `title`.
 */
export function shortError(threw: string): string {
  const parts = /^(\w*Error):\s*([\s\S]*)$/.exec(threw);
  const type = parts?.[1] ?? "Error";
  const message = (parts?.[2] ?? threw)
    .replace(/\([^)]*\)/g, "")
    .replace(/\b\d{4}-\d\d-\d\d\b/g, "")
    .replace(/\s+in\s+[A-Za-z]+\/[\w/+-]+/g, "")
    .replace(/[.\s]+$/, "");
  const words = message.split(/\s+/).filter(Boolean).slice(0, 4);
  return `throws ${type}: ${words.join(" ").toLowerCase()}`;
}

/** A returned UTC time as the room reads it: "2027-03-28T00:30:00.000Z" is "00:30 UTC". */
export const shortValue = (value: string): string =>
  /^\d{4}-\d\d-\d\dT(\d\d:\d\d)/.exec(value)
    ? `${value.slice(11, 16)} UTC`
    : value;

/** One agent's row in the picture of the answers. */
interface AgentPictureRow {
  id: string;
  label: string;
  lines: number;
  /** `lines` as a share of the longest answer, 0 to 1, for the size bar. */
  share: number;
  /** What the code gave on a Helsinki machine, cut short; `full` is the whole text. */
  chip: { kind: "value" | "error"; text: string; full: string };
  /** The owner's verdict on that value, when the transcript has one. */
  outcome: ReturnType<typeof agentAnswers>[number]["outcome"];
  /** One per machine time zone: marks with the same `group` are the same answer. */
  marks: { zone: string; group: number }[];
  /** How many different answers the machine zones gave. */
  distinct: number;
  /** "same on every machine" or "3 different answers". */
  spread: string;
  /** The spread as a sentence, for the strip's accessible name. */
  spreadSentence: string;
}

/**
 * The answers as a picture: a row per agent, each with its code size, its Helsinki answer and one
 * mark per machine zone coloured by answer. A zone's answer is what it gave on every Node major, so
 * a mark's colour changes only when the answer does. Empty until every answer is ready.
 */
export function agentPicture(
  answers: ReturnType<typeof agentAnswers>,
  runs: AgentRunFile,
): AgentPictureRow[] {
  const ready = answers.flatMap((a) =>
    a.quote.ready && runs[a.id]
      ? [{ ...a, quote: a.quote, run: runs[a.id]! }]
      : [],
  );
  if (ready.length === 0 || ready.length !== answers.length) return [];
  const longest = Math.max(...ready.map((a) => a.quote.lines));
  return ready.map(({ id, model, outcome, quote, run }) => {
    const seen: string[] = [];
    const marks = run.zones.map((zone, j) => {
      const key = JSON.stringify(run.values.map((row) => row[j]));
      if (!seen.includes(key)) seen.push(key);
      return { zone, group: seen.indexOf(key) };
    });
    const { value } = quote.shown;
    const distinct = seen.length;
    return {
      id,
      label: agentLabel(model),
      lines: quote.lines,
      share: quote.lines / longest,
      chip:
        typeof value === "string"
          ? { kind: "value", text: shortValue(value), full: value }
          : { kind: "error", text: shortError(value.threw), full: value.threw },
      outcome,
      marks,
      distinct,
      spread:
        distinct === 1
          ? "same on every machine"
          : `${distinct} different answers`,
      spreadSentence: zoneSpread({ distinct, zones: run.zones.length }),
    };
  });
}

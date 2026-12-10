/**
 * What Deck 0's opening says, read from `opening.json`: the show-of-hands prompts (the slides show
 * the questions only, no counts and no live input), the shouts the speaker can expect, and what the
 * catch-all helpers accept. Each helper's version must be the one `scripts/zone-matrix/package.json`
 * pins, because the type quoted is that version's own type definition; each note on `nextDay`
 * names a line of `date-kinds.json` `code`, and every call on the `Date` in that code has a note.
 * The code itself is that file's, never retyped here.
 */
import pins from "../../../../../scripts/zone-matrix/package.json";
import kinds from "./date-kinds.json";
import file from "./opening.json";

interface Helper {
  library: string;
  version: string;
  /** The type definition file the type is quoted from, inside the package. */
  file: string;
  type: string;
  definition: string;
  accepts: string[];
}

interface LineNote {
  /** A line of `nextDay`, as `date-kinds.json` `code` has it (indentation aside). */
  line: string;
  /** The text `DATE_CALL` finds on that line. */
  call: string;
  /** The call as the slide names it. */
  label: string;
  says: string;
}

export interface Opening {
  audience: { title: string; asks: { prompt: string; answers: string[] }[] };
  shout: {
    title: string;
    prompt: string;
    answers: string[];
    expected: { shout: string; slide: string }[];
  };
  catchAll: {
    title: string;
    helpers: Helper[];
    lines: LineNote[];
  };
}

/** The calls on a `Date` in `nextDay`: the constructor and each getter, setter and converter. */
const DATE_CALL = /new Date\(|\.(?:get|set|to)[A-Z]\w*\(/g; // date-ban: matches the quoted source, never runs

/** Reads the opening file against the zone-matrix pins and the code of `nextDay`. */
export function readOpening(
  opening: Opening,
  versions: Record<string, string>,
  code: string,
) {
  for (const h of opening.catchAll.helpers) {
    const pinned = versions[h.library];
    if (pinned !== h.version)
      throw new Error(
        `opening.json quotes ${h.library} ${h.version}, but scripts/zone-matrix/package.json pins ${pinned}. Quote the pinned version's ${h.type} from its ${h.file}.`,
      );
  }
  const lines = code.split("\n").map((l) => l.trim());
  for (const { line, call } of opening.catchAll.lines) {
    if (!lines.includes(line))
      throw new Error(
        `opening.json notes the line "${line}", which date-kinds.json code does not have`,
      );
    if (!line.includes(call))
      throw new Error(
        `opening.json notes the call "${call}", which is not on the line "${line}"`,
      );
  }
  const calls = code.match(DATE_CALL) ?? [];
  for (const call of calls)
    if (!opening.catchAll.lines.some((n) => n.call === call))
      throw new Error(
        `opening.json has no note for the call "${call}" in nextDay`,
      );
  return { ...opening, catchAll: { ...opening.catchAll, calls: calls.length } };
}

export const OPENING = readOpening(
  file as Opening,
  pins.dependencies,
  kinds.code,
);

/** The code of `nextDay`, from the one copy (`date-kinds.json`). */
export const NEXT_DAY = kinds.code;

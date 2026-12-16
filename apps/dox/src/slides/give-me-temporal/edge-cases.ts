/**
 * The edge-case slides' kickers, `abort` through `engines`.
 */

/**
 * The edge-case slides, in the order they show, each with its short topic. A slide's place in this
 * list sets the number its kicker prints and the total, so adding or removing one renumbers them.
 */
export const EDGE_CASES = [
  { id: "abort", topic: "Node crash" },
  { id: "week-year", topic: "Week year" },
  { id: "years", topic: "Persian calendar" },
  { id: "meiji", topic: "Japanese era" },
  { id: "indian", topic: "Indian calendar" },
  { id: "day-off", topic: "Chinese New Year" },
  { id: "new-moon", topic: "New moon" },
  { id: "manila", topic: "Lost day" },
  { id: "engines", topic: "Rounding" },
] as const;

/** The kicker over an edge-case slide: "Edge case 3 of 9 · Persian calendar". */
export function edgeCaseKicker(id: string): string {
  const index = EDGE_CASES.findIndex((e) => e.id === id);
  if (index === -1)
    throw new Error(`edgeCaseKicker: "${id}" is not in EDGE_CASES`);
  return `Edge case ${index + 1} of ${EDGE_CASES.length} · ${EDGE_CASES[index]!.topic}`;
}

/**
 * Draws an /upstream/ badge spec with the widget kit. What a badge says is `upstream-badges.ts`,
 * which build scripts also read.
 */
import { badge } from "../widgets/builders/badge";
import type { SafeHtml } from "../widgets/builders/html";
import type { BadgeSpec } from "./upstream-badges";

/** A spec as the kit chip; `fill` is the state badge's solid pill, `wrap` for a narrow column. */
export function chip(
  spec: BadgeSpec,
  opts: { fill?: boolean; wrap?: boolean } = {},
): SafeHtml {
  return badge({
    text: spec.text,
    tone: spec.tone,
    ...(spec.icon ? { icon: spec.icon } : {}),
    ...(spec.dim ? { dim: true } : {}),
    ...(opts.fill ? { fill: true } : {}),
    ...(opts.wrap ? { wrap: true } : {}),
  });
}

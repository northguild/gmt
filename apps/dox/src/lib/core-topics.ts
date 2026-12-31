/**
 * What the site reads about Core's topics (`data/core-topics.ts`): which ids a page may name,
 * and each section's glyph.
 *
 * A leaf module: `content.config.ts`, the sidebar and the generator scripts import it, so it
 * reaches nothing generated.
 */

import { CORE_TOPICS } from "../data/core-topics";
import { pageHref } from "./site";
import { STROKE } from "./industry-tags";

/** The ids a page's `topic` may name: a section without subheadings, or a subheading. */
export const CORE_TOPIC_PAGE_IDS: readonly string[] = CORE_TOPICS.flatMap(
  (topic) => (topic.subtopics ?? [topic]).map(({ id }) => id),
);

export function isCoreTopicPageId(id: string): boolean {
  return CORE_TOPIC_PAGE_IDS.includes(id);
}

/** The calendar systems guide, at the heading for a page's topic, or `null` for any other page. */
export function calendarGuideHref(topic: unknown): string | null {
  const anchor = CORE_TOPICS.flatMap((t) => t.subtopics ?? []).find(
    (t) => t.id === topic,
  )?.guide;
  return anchor === undefined
    ? null
    : pageHref(`/guides/core-date-operations/calendar-systems/#${anchor}`);
}

/** Icon inner-markup, keyed by the `icon` names in `data/core-topics.ts`, in the format of
 *  `INDUSTRY_ICON_PATHS`: a globe, a span between two ends, a flag, a stack of disks, a pulse
 *  and a month grid. */
export const TOPIC_ICON_PATHS: Readonly<Record<string, string>> = {
  "topic-time-zones": `<g ${STROKE}><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></g>`,
  "topic-dates-durations": `<g ${STROKE}><path d="M3 5v14M21 5v14M7 12h10M10 9l-3 3 3 3M14 9l3 3-3 3"/></g>`,
  "topic-opening-hours-holidays": `<g ${STROKE}><path d="M5 21V4h13l-3 4.5 3 4.5H5"/></g>`,
  "topic-timestamps-storage": `<g ${STROKE}><ellipse cx="12" cy="5.5" rx="8" ry="2.5"/><path d="M4 5.5v13c0 1.4 3.6 2.5 8 2.5s8-1.1 8-2.5v-13M4 12c0 1.4 3.6 2.5 8 2.5s8-1.1 8-2.5"/></g>`,
  "topic-time-scales": `<g ${STROKE}><path d="M2 12h4l3-8 6 16 3-8h4"/></g>`,
  "topic-calendars": `<g ${STROKE}><rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 3v4M16 3v4M7.5 14.5h.01M12 14.5h.01M16.5 14.5h.01"/></g>`,
};

/** The glyph of the section with this id, or `undefined` for any other value. */
export function topicIconPaths(id: unknown): string | undefined {
  const icon = CORE_TOPICS.find((topic) => topic.id === id)?.icon;
  return icon ? TOPIC_ICON_PATHS[icon] : undefined;
}

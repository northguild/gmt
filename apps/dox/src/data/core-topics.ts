/**
 * The headings Core is split into in the Tools menu and on the tools index, in the order they
 * are shown. A Core tool or checker names one in its frontmatter (`topic: calendars-maya`); a
 * section with subheadings is named through one of them. A topic is a heading, never an
 * industry: the page's tag stays `core`.
 *
 * This is the one place a label or the order is stated. `lib/core-topics.ts` reads it.
 */

/** A heading a page can name. */
export interface CoreSubtopic {
  id: string;
  label: string;
}

/** A section of Core. */
export interface CoreTopic extends CoreSubtopic {
  /** One sentence, shown under the section's heading on the tools index. */
  definition: string;
  /** A key of `TOPIC_ICON_PATHS`, the glyph beside the section's menu heading. */
  icon: string;
  subtopics?: readonly CoreSubtopic[];
}

export const CORE_TOPICS: readonly CoreTopic[] = [
  {
    id: "time-zones",
    label: "Time zones",
    definition:
      "Offsets, daylight-saving changes and times stored or planned in a named zone.",
    icon: "topic-time-zones",
  },
  {
    id: "dates-durations",
    label: "Dates and durations",
    definition:
      "Dates, lengths of time, and the spans and deadlines between them.",
    icon: "topic-dates-durations",
  },
  {
    id: "opening-hours-holidays",
    label: "Opening hours and holidays",
    definition: "When a place is open, and which days a holiday rule closes.",
    icon: "topic-opening-hours-holidays",
  },
  {
    id: "timestamps-storage",
    label: "Timestamps and storage",
    definition: "Timestamps as columns, identifiers and logs hold them.",
    icon: "topic-timestamps-storage",
  },
  {
    id: "time-scales",
    label: "Time scales",
    definition:
      "UTC, leap seconds, Julian days and the other counts that clocks and instruments keep.",
    icon: "topic-time-scales",
  },
  {
    id: "calendars",
    label: "Calendars",
    definition:
      "Dates in calendars used around the world, compared and converted.",
    icon: "topic-calendars",
    subtopics: [
      { id: "calendars-compare", label: "Compare and convert" },
      { id: "calendars-east-asia", label: "East Asia" },
      { id: "calendars-southeast-asia", label: "Southeast Asia" },
      { id: "calendars-south-asia", label: "South Asia" },
      { id: "calendars-tibet-mongolia", label: "Tibet and Mongolia" },
      { id: "calendars-islamic", label: "Islamic" },
      { id: "calendars-christian", label: "Christian" },
      { id: "calendars-bahai", label: "Baháʼí" },
      { id: "calendars-zoroastrian", label: "Zoroastrian" },
      { id: "calendars-maya", label: "Maya" },
    ],
  },
];

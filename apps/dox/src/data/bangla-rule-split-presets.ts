/** The Bangla Rule Split's presets: one ISO day each, chosen for what the three rules give it. */

interface SplitPreset {
  id: string;
  label: string;
  description: string;
  date: string;
}

export const CUSTOM_PRESET_ID = "custom";

export const SPLIT_PRESETS: readonly SplitPreset[] = [
  {
    id: "three-answers",
    label: "A day with three answers",
    description: "Each rule gives a different date.",
    date: "2019-10-16",
  },
  {
    id: "leap-choitro",
    label: "The 1988 rule's leap day",
    description: "31 Choitro under the 1988 rule.",
    date: "1990-04-14",
  },
  {
    id: "leap-falgun",
    label: "A leap day in Falgun",
    description: "31 Falgun under the 1994 rule.",
    date: "2024-03-14",
  },
  {
    id: "new-year",
    label: "1 Boishakh, or not yet",
    description: "The rules differ on whether the new year has begun.",
    date: "2026-04-14",
  },
  {
    id: "february",
    label: "21 February 2026",
    description: "The 2019 rule is one day behind the other two.",
    date: "2026-02-21",
  },
];

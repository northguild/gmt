/** Bangla Anniversary Dates' presets: a first year and Bangla day, and the question one to four years on. */

interface AnniversaryPreset {
  id: string;
  label: string;
  description: string;
  year: string;
  monthCode: string;
  day: string;
  later: 1 | 2 | 3 | 4;
  overflow: "constrain" | "reject";
}

export const CUSTOM_PRESET_ID = "custom";

export const ANNIVERSARY_PRESETS: readonly AnniversaryPreset[] = [
  {
    id: "leap-falgun-2019",
    label: "The 2019 rule's leap day",
    description: "1430 M11 30, and one year later.",
    year: "1430",
    monthCode: "M11",
    day: "30",
    later: 1,
    overflow: "constrain",
  },
  {
    id: "leap-falgun-1994",
    label: "The 1994 rule's leap day",
    description: "1402 M11 31, and one year later.",
    year: "1402",
    monthCode: "M11",
    day: "31",
    later: 1,
    overflow: "constrain",
  },
  {
    id: "leap-choitro",
    label: "The 1988 rule's leap day",
    description: "1396 M12 31, and four years later.",
    year: "1396",
    monthCode: "M12",
    day: "31",
    later: 4,
    overflow: "constrain",
  },
  {
    id: "new-year",
    label: "1 Boishakh",
    description: "1433 M01 1, and one year later.",
    year: "1433",
    monthCode: "M01",
    day: "1",
    later: 1,
    overflow: "constrain",
  },
  {
    id: "no-clamp",
    label: "A leap day, with no replacement day",
    description:
      "1430 M11 30, one year later, refusing a day that does not exist.",
    year: "1430",
    monthCode: "M11",
    day: "30",
    later: 1,
    overflow: "reject",
  },
];

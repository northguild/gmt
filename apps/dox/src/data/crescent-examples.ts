/**
 * The example criteria the crescent tools offer, the two notes they print, the two month names they
 * show and the facts about the calendar's years that a page needs before the library loads.
 *
 * The library has no default criterion. Each example is a literal object, as a reader could type it,
 * and its places and frames are this site's choice.
 */
import type { CrescentExample } from "~/lib/crescent-fields";

/** Points that stand for the whole Earth's far west and a dawn far east, for both global examples. */
const GLOBAL_EXTENSION = {
  places: [
    { latitude: 61.8, longitude: -166.1 },
    { latitude: 55, longitude: -163.2 },
    { latitude: 27.85, longitude: -115.08 },
    { latitude: -53.9, longitude: -71.3 },
  ],
  dawnPlace: { latitude: -41.29, longitude: 174.78 },
  dawnSunAltitude: -18,
};

/** The first is the one a tool opens with. */
export const CRESCENT_EXAMPLES: readonly CrescentExample[] = [
  {
    id: "kuala-lumpur",
    label: "3° and 6.4°, Kuala Lumpur",
    criterion: {
      kind: "place",
      minimumAltitude: 3,
      minimumElongation: 6.4,
      altitudeFrame: "topocentric",
      elongationFrame: "topocentric",
      places: [{ latitude: 3.14, longitude: 101.69 }],
      timeZone: "Asia/Kuala_Lumpur",
    },
  },
  {
    id: "anywhere-from-ground",
    label: "5° and 8°, anywhere on Earth, seen from the ground",
    criterion: {
      kind: "global",
      minimumAltitude: 5,
      minimumElongation: 8,
      altitudeFrame: "topocentric",
      extension: GLOBAL_EXTENSION,
    },
  },
  {
    id: "anywhere-from-centre",
    label: "5° and 8°, anywhere on Earth, from Earth's centre",
    criterion: {
      kind: "global",
      minimumAltitude: 5,
      minimumElongation: 8,
      altitudeFrame: "geocentric",
      extension: GLOBAL_EXTENSION,
    },
  },
  {
    id: "western-sumatra",
    label: "2.76° and 6.4°, three places in western Sumatra",
    criterion: {
      kind: "place",
      minimumAltitude: 2.76,
      minimumElongation: 6.4,
      altitudeFrame: "topocentric",
      elongationFrame: "geocentric",
      // Sabang, Simeulue and Enggano.
      places: [
        { latitude: 5.89, longitude: 95.32 },
        { latitude: 2.5, longitude: 96 },
        { latitude: -5.4, longitude: 102.2 },
      ],
      timeZone: "Asia/Jakarta",
    },
  },
];

export const EXAMPLE_NOTE =
  "The places and frames of these examples were chosen for this page. A published rule can leave them open, so check what your own authority uses.";

export const PREDICTION_NOTE =
  "These dates are computed. Where a country decides by sighting, the announced date can differ.";

/** The two months the tools name; every other month is its code alone. */
const MONTH_NAMES: Partial<Record<string, string>> = {
  M09: "Ramadan",
  M10: "Shawwal",
};

export const monthLabel = (code: string): string => {
  const name = MONTH_NAMES[code];
  return name === undefined ? code : `${code} ${name}`;
};

/** The years the calendar reads, needed at build time for a year slider. */
export const CRESCENT_RANGE = { firstYear: 1438, lastYear: 1631 } as const;

/**
 * The last year for which `islamic-umalqura` reads its own table. After it, Temporal's Umm al-Qura
 * calendar is the tabular civil one (https://tc39.es/proposal-intl-era-monthcode/).
 */
export const UMALQURA_LAST_YEAR = 1600;

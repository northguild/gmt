/**
 * Crescent criteria for the tests of the Islamic calendar by crescent visibility, and the values its
 * functions must refuse. Each refused value is made per use, because a Proxy can be revoked.
 */
import type {
  CrescentGlobalCriterion,
  CrescentMonthStart,
  CrescentPlaceCriterion,
} from "../../types";
import { hostileProxy, revokedProxy } from "../hostileValues";

/** Altitude 3 and elongation 6.4 degrees at Kuala Lumpur, the values Malaysia uses since 1443 AH. */
export const KUALA_LUMPUR: CrescentPlaceCriterion = {
  kind: "place",
  minimumAltitude: 3,
  minimumElongation: 6.4,
  altitudeFrame: "topocentric",
  elongationFrame: "topocentric",
  places: [{ latitude: 3.14, longitude: 101.69 }],
  timeZone: "Asia/Kuala_Lumpur",
};

/**
 * Altitude 5 and elongation 8 degrees anywhere on Earth, with the extension to the Americas. The four
 * American places are a test choice: no source publishes its places or grid. Never move a place, a
 * frame or a threshold to make a published date match; a change in the dates that differ is a finding.
 */
export const GLOBAL_TOPOCENTRIC: CrescentGlobalCriterion = {
  kind: "global",
  minimumAltitude: 5,
  minimumElongation: 8,
  altitudeFrame: "topocentric",
  extension: {
    places: [
      { latitude: 61.8, longitude: -166.1 },
      { latitude: 55, longitude: -163.2 },
      { latitude: 27.85, longitude: -115.08 },
      { latitude: -53.9, longitude: -71.3 },
    ],
    dawnPlace: { latitude: -41.29, longitude: 174.78 },
    dawnSunAltitude: -18,
  },
};

/** The same with the altitude measured from the Earth's centre. */
export const GLOBAL_GEOCENTRIC: CrescentGlobalCriterion = {
  ...GLOBAL_TOPOCENTRIC,
  altitudeFrame: "geocentric",
};

/** Shawwal 1443 as Malaysia announced it after a sighting, a day before the computed date. */
export const ANNOUNCED_SHAWWAL: CrescentMonthStart = {
  year: 1443,
  monthCode: "M10",
  start: "2022-05-02",
};

type Made = [label: string, make: () => unknown];

/** `base` with each of its members in turn replaced by a hostile value or a getter that throws. */
function hostileMembers(
  name: string,
  base: object,
  wrap: (value: unknown) => unknown = (value) => value,
): Made[] {
  return Object.keys(base).flatMap((member): Made[] => [
    [
      `${name} with a Proxy that throws as ${member}`,
      () => wrap({ ...base, [member]: hostileProxy() }),
    ],
    [
      `${name} with a revoked Proxy as ${member}`,
      () => wrap({ ...base, [member]: revokedProxy() }),
    ],
    [
      `${name} with a getter that throws as ${member}`,
      () =>
        wrap(
          Object.defineProperty({ ...base }, member, {
            get() {
              throw new TypeError("hostile getter");
            },
          }),
        ),
    ],
    [`${name} without ${member}`, () => wrap({ ...base, [member]: undefined })],
  ]);
}

const { extension } = GLOBAL_TOPOCENTRIC;
const inPlaces = (place: unknown) => ({ ...KUALA_LUMPUR, places: [place] });
const inExtension = (value: unknown) => ({
  ...GLOBAL_TOPOCENTRIC,
  extension: value,
});

/** Values that are not a crescent criterion. */
export const BAD_CRITERIA: Made[] = [
  ["undefined", () => undefined],
  ["null", () => null],
  ["an array holding a criterion", () => [KUALA_LUMPUR]],
  ["a string", () => "place"],
  ["a number", () => 3],
  ["an empty object", () => ({})],
  ["an unknown kind", () => ({ ...KUALA_LUMPUR, kind: "sighting" })],
  ["no places", () => ({ ...KUALA_LUMPUR, places: [] })],
  ["a Proxy that throws on any trap", hostileProxy],
  ["a revoked Proxy", revokedProxy],
  ...hostileMembers("place", KUALA_LUMPUR),
  ...hostileMembers("global", GLOBAL_TOPOCENTRIC),
  ...hostileMembers("observing place", KUALA_LUMPUR.places[0], inPlaces),
  ...hostileMembers("extension", extension as object, inExtension),
  ["place with a Proxy that throws in places", () => inPlaces(hostileProxy())],
  ["place with a revoked Proxy in places", () => inPlaces(revokedProxy())],
];

const inMonthStarts = (...entries: unknown[]) => ({ monthStarts: entries });

/** Values that are not an options object, or whose `monthStarts` does not fit `KUALA_LUMPUR`. */
export const BAD_OPTIONS: Made[] = [
  ["null", () => null],
  ["a string", () => "x"],
  ["a number", () => 1],
  ["a Proxy that throws on any trap", hostileProxy],
  ["a revoked Proxy", revokedProxy],
  ["monthStarts null", () => ({ monthStarts: null })],
  ["monthStarts a string", () => ({ monthStarts: "2022-05-02" })],
  ["monthStarts one entry", () => ({ monthStarts: ANNOUNCED_SHAWWAL })],
  ["monthStarts a hostile Proxy", () => ({ monthStarts: hostileProxy() })],
  ["monthStarts a revoked Proxy", () => ({ monthStarts: revokedProxy() })],
  ["a hostile Proxy in monthStarts", () => inMonthStarts(hostileProxy())],
  ["a revoked Proxy in monthStarts", () => inMonthStarts(revokedProxy())],
  ...hostileMembers("month start", ANNOUNCED_SHAWWAL, inMonthStarts),
  [
    "a month given twice",
    () => inMonthStarts(ANNOUNCED_SHAWWAL, ANNOUNCED_SHAWWAL),
  ],
  [
    "a start that leaves the month before 28 days",
    () => inMonthStarts({ ...ANNOUNCED_SHAWWAL, start: "2022-05-01" }),
  ],
];

/** Strings that are not a strict ISO 8601 calendar date. */
export const BAD_DATES = [
  "",
  "2024-02-30",
  "2026-02-19T10:00",
  "2026-02-19T10:00+08:00[Asia/Kuala_Lumpur]",
  "2026-02-19[u-ca=islamic-civil]",
];

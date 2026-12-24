import { beforeEach, describe, expect, it } from "vitest";
import {
  GLOBAL_GEOCENTRIC,
  GLOBAL_TOPOCENTRIC,
  KUALA_LUMPUR,
} from "../../../test/computedCalendar/islamicCrescentCriteria";
import {
  INDONESIA,
  INDONESIA_THREE_DEGREES,
  SINGAPORE,
} from "../../../test/computedCalendar/islamicCrescentCore";
import { epochDayOfIso } from "../../../test/computedCalendar/oracle";
import { hostileProxy, revokedProxy } from "../../../test/hostileValues";
import type {
  CrescentCriterion,
  CrescentGlobalCriterion,
  CrescentPlaceCriterion,
} from "../../../types";
import {
  deltaTSecondsAt,
  EPOCH_JD,
  SECONDS_PER_DAY,
} from "../../astronomy/deltaT";
import { newMoonTT } from "../../astronomy/newMoon";
import { sunsetUT } from "../../astronomy/sunset";
import { isoDateString } from "../../epochDay";
import {
  crescentMonthStarts,
  isSeenOn,
  lunationOf,
  monthStart,
  resetMonthStartCache,
  sharedMonths,
} from "./monthStarts";
import { crescentAt, isMet } from "./visibility";

/** The Kuala Lumpur values at another place. */
const at = (
  latitude: number,
  longitude: number,
  timeZone: string,
): CrescentPlaceCriterion => ({
  ...KUALA_LUMPUR,
  places: [{ latitude, longitude }],
  timeZone,
});
const ISTANBUL = at(41, 29, "Europe/Istanbul");
const HELSINKI = at(60, 25, "Europe/Helsinki");
const LONDON = at(51.5, 0, "Europe/London");
/** The Türkiye values, 5 and 8 degrees, at one place. */
const RIYADH: CrescentPlaceCriterion = {
  ...at(24.7, 46.7, "Asia/Riyadh"),
  minimumAltitude: 5,
  minimumElongation: 8,
};
const NORTH_65: CrescentPlaceCriterion = {
  ...at(65, 25.5, "Europe/Helsinki"),
  minimumAltitude: 5,
  minimumElongation: 8,
};
const USHUAIA = at(-54.8, -68.3, "America/Argentina/Ushuaia");
/** Values well above the published ones: many a second evening does not meet them. */
const HIGH_GLOBAL: CrescentGlobalCriterion = {
  ...GLOBAL_TOPOCENTRIC,
  minimumAltitude: 12,
  minimumElongation: 20,
  extension: null,
};
const TONGA = at(-21.14, -175.2, "Pacific/Tongatapu");
const TONGA_PAGO = at(-21.14, -175.2, "Pacific/Pago_Pago");

/** Three places in Indonesia, with the elongation from the Earth's centre. */
const THREE_PLACES: CrescentPlaceCriterion = {
  ...KUALA_LUMPUR,
  elongationFrame: "geocentric",
  places: [
    { latitude: 5.89, longitude: 95.32 },
    { latitude: 2.5, longitude: 96 },
    { latitude: -5.4, longitude: 102.2 },
  ],
  timeZone: "Asia/Jakarta",
};

const FIRST = lunationOf(1438, 1);
/** 1 Muharram 1632, which ends the last year. */
const END = lunationOf(1632, 1);
const monthOf = (monthCode: string): number => Number(monthCode.slice(1));

/** The ISO start of a month with the supplied starts taken in. */
function startOf(
  criterion: CrescentCriterion,
  year: number,
  monthCode: string,
  monthStarts?: unknown,
): string {
  return isoDateString(
    crescentMonthStarts(
      criterion,
      monthStarts,
    )(lunationOf(year, monthOf(monthCode))),
  );
}

beforeEach(resetMonthStartCache);

describe("lunationOf", () => {
  it.each`
    year    | month | k
    ${1447} | ${1}  | ${315}
    ${1446} | ${12} | ${314}
    ${1438} | ${1}  | ${207}
    ${1632} | ${1}  | ${2535}
  `("numbers month $month of $year as lunation $k", ({ year, month, k }) => {
    expect(lunationOf(year, month)).toBe(k);
  });
});

describe("isSeenOn", () => {
  const seen = (
    criterion: CrescentCriterion,
    year: number,
    month: number,
    evening: string,
  ): boolean =>
    isSeenOn(
      sharedMonths(criterion),
      lunationOf(year, month),
      epochDayOfIso(evening),
    );

  // Each value is measured at the sunset that decides, and is at least 0.12 degrees from its limit,
  // which is 20 times the largest difference between this module's angles and JPL DE440.
  it.each`
    label                    | criterion                                     | year    | month | evening         | expected | why
    ${"Malaysia"}            | ${KUALA_LUMPUR}                               | ${1438} | ${1}  | ${"2016-10-01"} | ${false} | ${"1.6 degrees short on the day of the conjunction"}
    ${"Malaysia"}            | ${KUALA_LUMPUR}                               | ${1438} | ${1}  | ${"2016-10-02"} | ${true}  | ${"met a day later"}
    ${"Malaysia"}            | ${KUALA_LUMPUR}                               | ${1447} | ${9}  | ${"2026-02-17"} | ${false} | ${"the conjunction comes 33 minutes after sunset"}
    ${"Istanbul"}            | ${ISTANBUL}                                   | ${1445} | ${4}  | ${"2023-10-15"} | ${false} | ${"altitude 0.77 short"}
    ${"Istanbul"}            | ${ISTANBUL}                                   | ${1446} | ${5}  | ${"2024-11-02"} | ${false} | ${"second evening, altitude 0.84"}
    ${"Istanbul"}            | ${ISTANBUL}                                   | ${1446} | ${5}  | ${"2024-11-03"} | ${true}  | ${"third evening, altitude 5.58"}
    ${"Helsinki"}            | ${HELSINKI}                                   | ${1478} | ${3}  | ${"2055-09-21"} | ${true}  | ${"met by 0.42"}
    ${"Tonga"}               | ${TONGA}                                      | ${1447} | ${10} | ${"2026-03-19"} | ${false} | ${"Tonga keeps the date of its west"}
    ${"Tonga"}               | ${TONGA}                                      | ${1447} | ${10} | ${"2026-03-20"} | ${true}  | ${"the evening of 19 March by its longitude"}
    ${"Tonga Pago"}          | ${TONGA_PAGO}                                 | ${1447} | ${10} | ${"2026-03-19"} | ${true}  | ${"the same evening, dated east of the line"}
    ${"global topocentric"}  | ${GLOBAL_TOPOCENTRIC}                         | ${1446} | ${10} | ${"2025-03-29"} | ${true}  | ${"met only by the extension"}
    ${"global, no later"}    | ${{ ...GLOBAL_TOPOCENTRIC, extension: null }} | ${1446} | ${10} | ${"2025-03-29"} | ${false} | ${"no extension"}
    ${"global topocentric"}  | ${GLOBAL_TOPOCENTRIC}                         | ${1447} | ${10} | ${"2026-03-19"} | ${true}  | ${"met before 24:00 UT"}
    ${"global topocentric"}  | ${GLOBAL_TOPOCENTRIC}                         | ${1447} | ${9}  | ${"2026-02-17"} | ${false} | ${"not met anywhere"}
    ${"global geocentric"}   | ${GLOBAL_GEOCENTRIC}                          | ${1447} | ${9}  | ${"2026-02-17"} | ${true}  | ${"met in Alaska from the centre"}
    ${"global topocentric"}  | ${GLOBAL_TOPOCENTRIC}                         | ${1447} | ${12} | ${"2026-05-16"} | ${false} | ${"met in Alaska, but the conjunction is 2.2 hours after dawn"}
    ${"global topocentric"}  | ${GLOBAL_TOPOCENTRIC}                         | ${1447} | ${12} | ${"2026-05-15"} | ${false} | ${"before the conjunction"}
    ${"global at 12 and 20"} | ${HIGH_GLOBAL}                                | ${1446} | ${10} | ${"2025-03-30"} | ${true}  | ${"24:00 UT of the second day"}
  `(
    "$label $year-$month on the evening of $evening: $expected ($why)",
    ({ criterion, year, month, evening, expected }) => {
      expect(seen(criterion, year, month, evening)).toBe(expected);
    },
  );

  it("is met when any one of the places meets the values", () => {
    const [istanbul] = ISTANBUL.places;
    // 41 S on Istanbul's meridian: in October the Moon stands well above the Sun's setting place.
    const southern = { latitude: -41, longitude: 29 };
    const on = (places: CrescentPlaceCriterion["places"]) =>
      seen({ ...ISTANBUL, places }, 1445, 4, "2023-10-15");

    expect(on([istanbul])).toBe(false);
    expect(on([southern])).toBe(true);
    expect(on([istanbul, southern])).toBe(true);
    expect(on([southern, istanbul])).toBe(true);
  });
});

/** Years in each sampled run of months. */
const WINDOW_YEARS = 4;

/**
 * The starts of 48 months from 1 Muharram of `year` by one chain that runs forward from `history`
 * months before them and asks one thing: was the crescent met on the evening of the 29th, after the
 * conjunction? It uses the astronomy only. The civil date of each place here is its local mean date.
 * `history` is longer than the chain needs to forget where it began: 25 months up to 51.5 degrees of
 * latitude, 62 at 60 degrees, 165 at 65.
 */
function startsByTwentyNinth(
  criterion: CrescentCriterion,
  year: number,
  history: number,
): number[] {
  const conjunctionOf = (k: number) => {
    const jdTT = newMoonTT(k);
    const deltaT = deltaTSecondsAt(jdTT);

    return { deltaT, jdUT: jdTT - deltaT / SECONDS_PER_DAY };
  };
  const met = (evening: number, k: number): boolean => {
    const { deltaT, jdUT } = conjunctionOf(k);
    const jd0 = evening + EPOCH_JD;
    if (criterion.kind === "global") {
      return (
        jd0 + 1 > jdUT && isMet(crescentAt(jd0 + 1, null, criterion), criterion)
      );
    }

    return criterion.places.some((place) => {
      const sunset = sunsetUT(jd0, place.latitude, place.longitude, deltaT);

      return (
        sunset > jdUT && isMet(crescentAt(sunset, place, criterion), criterion)
      );
    });
  };
  const first = lunationOf(year, 1);
  const starts: number[] = [];
  let date = Math.floor(conjunctionOf(first - history).jdUT - EPOCH_JD) + 2;
  for (let k = first - history + 1; k < first + 12 * WINDOW_YEARS; k++) {
    date += met(date + 28, k) ? 29 : 30;
    if (k >= first) starts.push(date);
  }

  return starts;
}

/** Each criterion with the history its chain gets, over four runs of months. */
const CHAINS = [
  { label: "Kuala Lumpur", criterion: KUALA_LUMPUR, history: 36 },
  { label: "Riyadh, 5 and 8", criterion: RIYADH, history: 48 },
  { label: "Istanbul", criterion: ISTANBUL, history: 48 },
  { label: "London", criterion: LONDON, history: 48 },
  { label: "Ushuaia", criterion: USHUAIA, history: 96 },
  { label: "60 N", criterion: HELSINKI, history: 96 },
  { label: "65 N, 5 and 8", criterion: NORTH_65, history: 192 },
  { label: "three places", criterion: THREE_PLACES, history: 36 },
  { label: "the globe, 12 and 20", criterion: HIGH_GLOBAL, history: 48 },
  // The start, 1446 and 1447, the middle and the end of the range.
].flatMap((chain) =>
  [1438, 1446, 1535, 1628].map((year) => ({ ...chain, year })),
);

/** The range in quarters, as first and last years. */
const QUARTERS = [
  [1438, 1486],
  [1487, 1535],
  [1536, 1583],
  [1584, 1631],
];

describe("crescentMonthStarts without supplied starts", () => {
  it.each`
    label           | criterion       | year    | monthCode | expected        | why
    ${"Malaysia"}   | ${KUALA_LUMPUR} | ${1438} | ${"M01"}  | ${"2016-10-03"} | ${"the first month of the range"}
    ${"Malaysia"}   | ${KUALA_LUMPUR} | ${1447} | ${"M09"}  | ${"2026-02-19"} | ${"published"}
    ${"Malaysia"}   | ${KUALA_LUMPUR} | ${1447} | ${"M10"}  | ${"2026-03-21"} | ${"published"}
    ${"Malaysia"}   | ${KUALA_LUMPUR} | ${1443} | ${"M10"}  | ${"2022-05-03"} | ${"a day after the published date"}
    ${"Istanbul"}   | ${ISTANBUL}     | ${1445} | ${"M04"}  | ${"2023-10-16"} | ${"unmet on the evening of the 29th, so 30 days"}
    ${"Helsinki"}   | ${HELSINKI}     | ${1478} | ${"M03"}  | ${"2055-09-23"} | ${"met on the 28th, and a month has at least 29 days"}
    ${"London"}     | ${LONDON}       | ${1446} | ${"M05"}  | ${"2024-11-04"} | ${"second evening unmet, altitude -1.43"}
    ${"Istanbul"}   | ${ISTANBUL}     | ${1446} | ${"M05"}  | ${"2024-11-04"} | ${"second evening unmet, altitude 0.84"}
    ${"Istanbul"}   | ${ISTANBUL}     | ${1447} | ${"M05"}  | ${"2025-10-24"} | ${"second evening unmet, altitude 0.19"}
    ${"Riyadh"}     | ${RIYADH}       | ${1446} | ${"M05"}  | ${"2024-11-04"} | ${"second evening unmet, altitude 4.10 of 5"}
    ${"Tonga"}      | ${TONGA}        | ${1447} | ${"M10"}  | ${"2026-03-21"} | ${"the date of the west"}
    ${"Tonga Pago"} | ${TONGA_PAGO}   | ${1447} | ${"M10"}  | ${"2026-03-20"} | ${"the date of the east"}
  `(
    "starts $label $year-$monthCode on $expected ($why)",
    ({ criterion, year, monthCode, expected }) => {
      expect(startOf(criterion, year, monthCode)).toBe(expected);
    },
  );

  it.each(
    [
      { label: "Kuala Lumpur", criterion: KUALA_LUMPUR },
      { label: "Indonesia at 2.76", criterion: INDONESIA },
      { label: "Indonesia at 3", criterion: INDONESIA_THREE_DEGREES },
      { label: "Singapore", criterion: SINGAPORE },
      { label: "global topocentric", criterion: GLOBAL_TOPOCENTRIC },
      { label: "global geocentric", criterion: GLOBAL_GEOCENTRIC },
      { label: "60 N", criterion: HELSINKI },
    ].flatMap((row) => QUARTERS.map(([from, to]) => ({ ...row, from, to }))),
  )(
    "gives every month from $from to $to 29 or 30 days for $label",
    ({ criterion, from, to }) => {
      const start = crescentMonthStarts(criterion, undefined);
      const lengths = new Set<number>();
      for (let k = lunationOf(from, 1); k < lunationOf(to + 1, 1); k++) {
        lengths.add(start(k + 1) - start(k));
      }
      expect([...lengths].sort()).toEqual([29, 30]);
    },
  );

  it.each`
    label                  | criterion
    ${"60 N"}              | ${HELSINKI}
    ${"global geocentric"} | ${GLOBAL_GEOCENTRIC}
  `(
    "gives the same starts for $label whatever is asked first",
    ({ criterion }) => {
      const lunations = Array.from({ length: 100 }, (_, i) => FIRST + i);
      const alone = lunations.map((k) => {
        resetMonthStartCache();
        return monthStart(sharedMonths(criterion), k);
      });
      resetMonthStartCache();
      const months = sharedMonths(criterion);
      for (let k = FIRST + 150; k >= FIRST; k--) monthStart(months, k);
      expect(lunations.map((k) => monthStart(months, k))).toEqual(alone);
    },
  );

  it.each(CHAINS)(
    "equals a chain that asks only about the evening of the 29th for $label from $year",
    ({ criterion, year, history }) => {
      const start = crescentMonthStarts(criterion, undefined);
      const expected = startsByTwentyNinth(criterion, year, history);

      expect(expected).toHaveLength(12 * WINDOW_YEARS);
      expect(
        expected.map((_, index) => start(lunationOf(year, 1) + index)),
      ).toEqual(expected);
    },
  );

  it("throws RangeError for values that the Moon never reaches", () => {
    const never = { ...KUALA_LUMPUR, minimumElongation: 180 };

    expect(() => crescentMonthStarts(never, undefined)(FIRST)).toThrow(
      RangeError,
    );
  });
});

describe("sharedMonths", () => {
  const numbered = (minimumAltitude: number): CrescentPlaceCriterion => ({
    ...KUALA_LUMPUR,
    minimumAltitude,
  });

  it("finds a criterion by its values, not by its object", () => {
    expect(sharedMonths(numbered(3))).toBe(sharedMonths(numbered(3)));
    expect(sharedMonths(numbered(3))).not.toBe(sharedMonths(numbered(4)));
  });

  it("keeps 16 criteria and drops the oldest", () => {
    const first = sharedMonths(numbered(0));
    const second = sharedMonths(numbered(1));
    for (let i = 2; i <= 16; i++) sharedMonths(numbered(i));
    expect(sharedMonths(numbered(1))).toBe(second);
    expect(sharedMonths(numbered(0))).not.toBe(first);
  });
});

describe("crescentMonthStarts with supplied starts", () => {
  const supplied = (year: number, monthCode: string, start: string) => ({
    year,
    monthCode,
    start,
  });
  // Malaysia announced 1 Shawwal 1443 a day before the date its values give.
  const SHAWWAL = supplied(1443, "M10", "2022-05-02");
  // Next month a day early too: 29 days after it, where the values give 1 June.
  const DHU_AL_QADA = supplied(1443, "M11", "2022-05-31");

  it("takes one start and leaves the months around it as computed", () => {
    const starts = ["M08", "M09", "M10", "M11", "M12"].map((monthCode) =>
      startOf(KUALA_LUMPUR, 1443, monthCode, [SHAWWAL]),
    );
    expect(starts).toEqual([
      "2022-03-04",
      "2022-04-03",
      "2022-05-02",
      "2022-06-01",
      "2022-07-01",
    ]);
  });

  it.each`
    order         | monthStarts
    ${"in order"} | ${[SHAWWAL, DHU_AL_QADA]}
    ${"reversed"} | ${[DHU_AL_QADA, SHAWWAL]}
  `(
    "takes two early starts in a row, $order, and moves the month after them",
    ({ monthStarts }) => {
      // 1443-12 may not have its computed 1 July: that would give 1443-11 31 days.
      expect(startOf(KUALA_LUMPUR, 1443, "M10", monthStarts)).toBe(
        "2022-05-02",
      );
      expect(startOf(KUALA_LUMPUR, 1443, "M11", monthStarts)).toBe(
        "2022-05-31",
      );
      expect(startOf(KUALA_LUMPUR, 1443, "M12", monthStarts)).toBe(
        "2022-06-30",
      );
      expect(startOf(KUALA_LUMPUR, 1444, "M01", monthStarts)).toBe(
        "2022-07-30",
      );
    },
  );

  it("returns to the computed sequence when a later supplied start names it", () => {
    // 1443-12 supplied as computed gives 1443-11 31 days after the early start.
    expect(() =>
      crescentMonthStarts(KUALA_LUMPUR, [
        SHAWWAL,
        DHU_AL_QADA,
        supplied(1443, "M12", "2022-07-01"),
      ]),
    ).toThrow(RangeError);
    // Supplied as the rule moves it, it changes nothing.
    expect(
      startOf(KUALA_LUMPUR, 1444, "M01", [
        SHAWWAL,
        DHU_AL_QADA,
        supplied(1443, "M12", "2022-06-30"),
      ]),
    ).toBe("2022-07-30");
  });

  it("refuses the start at which a run of short months is 3 days early", () => {
    // Computed: 05-03, 06-01, 07-01, 07-30, 08-29. Each start below ends a month of 29 days, so
    // only its distance from the computed start can refuse one.
    const run = [
      SHAWWAL,
      DHU_AL_QADA,
      supplied(1443, "M12", "2022-06-29"),
      supplied(1444, "M01", "2022-07-28"),
      supplied(1444, "M02", "2022-08-26"),
    ];
    expect(startOf(KUALA_LUMPUR, 1444, "M01", run.slice(0, 4))).toBe(
      "2022-07-28",
    );
    expect(() => crescentMonthStarts(KUALA_LUMPUR, run)).toThrow(RangeError);
  });

  it.each`
    label                                  | monthStarts
    ${"undefined"}                         | ${undefined}
    ${"an empty list"}                     | ${[]}
    ${"a start equal to the computed one"} | ${[supplied(1443, "M10", "2022-05-03")]}
  `("changes nothing for $label", ({ monthStarts }) => {
    const plain = crescentMonthStarts(KUALA_LUMPUR, undefined);
    const start = crescentMonthStarts(KUALA_LUMPUR, monthStarts);
    for (let k = FIRST; k <= FIRST + 120; k++) expect(start(k)).toBe(plain(k));
  });

  it("never puts a supplied start in the shared cache", () => {
    const months = sharedMonths(KUALA_LUMPUR);
    expect(startOf(KUALA_LUMPUR, 1443, "M10", [SHAWWAL, DHU_AL_QADA])).toBe(
      "2022-05-02",
    );
    expect(startOf(KUALA_LUMPUR, 1443, "M10")).toBe("2022-05-03");
    expect(startOf(KUALA_LUMPUR, 1443, "M12")).toBe("2022-07-01");
    expect(isoDateString(monthStart(months, lunationOf(1443, 10)))).toBe(
      "2022-05-03",
    );
  });

  it("takes a start for the first month of the range", () => {
    // 1437-12 starts on 2016-09-03, so 1438-01 can only start on 2 or 3 October.
    const early = [supplied(1438, "M01", "2016-10-02")];
    expect(startOf(KUALA_LUMPUR, 1438, "M01", early)).toBe("2016-10-02");
    expect(() =>
      crescentMonthStarts(KUALA_LUMPUR, [supplied(1438, "M01", "2016-10-04")]),
    ).toThrow(RangeError);
  });

  it("takes a start for the last month of the range", () => {
    const plain = crescentMonthStarts(KUALA_LUMPUR, undefined);
    const last = END - 1;
    // The month before has 29 or 30 days, and the other length is the only other start allowed.
    const other = 2 * plain(last - 1) + 59 - plain(last);
    const start = crescentMonthStarts(KUALA_LUMPUR, [
      supplied(1631, "M12", isoDateString(other)),
    ]);
    expect(start(last)).toBe(other);
    expect(start(last - 1)).toBe(plain(last - 1));
    expect([29, 30]).toContain(start(END) - other);
  });

  it.each`
    label                                  | monthStarts
    ${"null"}                              | ${null}
    ${"a string"}                          | ${"2022-05-02"}
    ${"an object without the list"}        | ${SHAWWAL}
    ${"a null entry"}                      | ${[null]}
    ${"a string entry"}                    | ${["2022-05-02"]}
    ${"a sparse list"}                     | ${Object.assign([], { length: 1e9 })}
    ${"3 days late"}                       | ${[supplied(1443, "M10", "2022-05-06")]}
    ${"3 days early"}                      | ${[supplied(1443, "M10", "2022-04-30")]}
    ${"a month before of 28 days"}         | ${[supplied(1443, "M11", "2022-05-31")]}
    ${"a month before of 31 days"}         | ${[supplied(1443, "M10", "2022-05-04")]}
    ${"the same month twice"}              | ${[SHAWWAL, { ...SHAWWAL }]}
    ${"the same month with two dates"}     | ${[SHAWWAL, supplied(1443, "M10", "2022-05-03")]}
    ${"a year before the range"}           | ${[supplied(1437, "M12", "2016-09-03")]}
    ${"a year after the range"}            | ${[supplied(1632, "M01", "2204-12-20")]}
    ${"a fractional year"}                 | ${[{ ...SHAWWAL, year: 1443.5 }]}
    ${"a string year"}                     | ${[{ ...SHAWWAL, year: "1443" }]}
    ${"M13"}                               | ${[{ ...SHAWWAL, monthCode: "M13" }]}
    ${"M00"}                               | ${[{ ...SHAWWAL, monthCode: "M00" }]}
    ${"a leap month"}                      | ${[{ ...SHAWWAL, monthCode: "M10L" }]}
    ${"a month number"}                    | ${[{ ...SHAWWAL, monthCode: 10 }]}
    ${"a date that does not exist"}        | ${[{ ...SHAWWAL, start: "2022-04-31" }]}
    ${"a date-time"}                       | ${[{ ...SHAWWAL, start: "2022-05-02T00:00" }]}
    ${"an annotated date"}                 | ${[{ ...SHAWWAL, start: "2022-05-02[u-ca=iso8601]" }]}
    ${"a missing start"}                   | ${[{ year: 1443, monthCode: "M10" }]}
    ${"one bad entry after a good one"}    | ${[SHAWWAL, null]}
    ${"a throwing Proxy"}                  | ${hostileProxy()}
    ${"a revoked Proxy"}                   | ${revokedProxy()}
    ${"an entry that is a throwing Proxy"} | ${[hostileProxy()]}
  `("refuses $label", ({ monthStarts }) => {
    expect(() => crescentMonthStarts(KUALA_LUMPUR, monthStarts)).toThrow();
  });

  it("reads each member once", () => {
    const reads: string[] = [];
    const entry = new Proxy(SHAWWAL, {
      get(target, key, receiver) {
        reads.push(String(key));
        return Reflect.get(target, key, receiver);
      },
    });
    crescentMonthStarts(KUALA_LUMPUR, [entry]);
    expect(reads.sort()).toEqual(["monthCode", "start", "year"]);
  });
});

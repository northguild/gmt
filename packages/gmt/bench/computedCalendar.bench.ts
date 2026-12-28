import { describe, vi } from "vitest";
import {
  type ComputedCalendar,
  computedDateAdd,
  computedDateUntil,
} from "../src/internal/computedCalendar";
import {
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
  epochDayOf,
} from "../src/internal/epochDay";
import {
  ARMENIAN_CALENDAR,
  armenianFieldsAt,
} from "../src/internal/computedCalendar/armenian";
import { BANGLA_RULES } from "../src/internal/computedCalendar/bangla";
import { ZOROASTRIAN_VARIANTS } from "../src/internal/computedCalendar/zoroastrian";
import { NANAKSHAHI_CALENDAR } from "../src/internal/computedCalendar/nanakshahi";
import { JAVANESE_CALENDARS } from "../src/internal/computedCalendar/javanese";
import {
  wetonAt,
  wetonDayFrom,
} from "../src/internal/computedCalendar/javaneseWeton";
import {
  BAHAI_CALENDAR,
  BAHAI_FIRST_EPOCH_DAY,
  BAHAI_LAST_EPOCH_DAY,
  bahaiFieldsAt,
  tehranSunsetUT,
} from "../src/internal/computedCalendar/bahai";
import { birthOfTheBabEpochDay } from "../src/internal/bahaiHolyDays";
import { sunPositionAt } from "../src/internal/astronomy/sunLongitude";
import { JULIAN_CALENDAR } from "../src/internal/computedCalendar/julian";
import {
  REVISED_JULIAN_CALENDAR,
  revisedJulianFieldsAt,
} from "../src/internal/computedCalendar/revisedJulian";
import {
  formatMayaLongCount,
  mayaCalendarRoundOnOrBefore,
  mayaEpochDayOf,
  mayaHaabAt,
  mayaHaabOnOrBefore,
  mayaLongCountAt,
  mayaTzolkinAt,
  mayaTzolkinOnOrBefore,
  parseMayaLongCount,
} from "../src/internal/computedCalendar/maya";
import {
  pawukonAt,
  pawukonOnOrAfter,
  pawukonOnOrBefore,
} from "../src/internal/computedCalendar/pawukon";
import {
  VIETNAMESE_CALENDAR,
  vietnameseFieldsAt,
} from "../src/internal/computedCalendar/vietnamese";
import {
  BURMESE_CALENDAR,
  BURMESE_FIRST_EPOCH_DAY,
  burmeseFieldsAt,
} from "../src/internal/computedCalendar/burmese";
import { japaneseLunisolarCalendarOf } from "../src/internal/computedCalendar/japaneseLunisolar";
import {
  THAI_LUNAR_CALENDAR,
  THAI_LUNAR_FIRST_EPOCH_DAY,
} from "../src/internal/computedCalendar/thaiLunar";
import {
  LAO_LUNAR_CALENDAR,
  LAO_LUNAR_FIRST_EPOCH_DAY,
} from "../src/internal/computedCalendar/laoLunar";
import {
  KHMER_LUNAR_CALENDAR,
  KHMER_LUNAR_FIRST_EPOCH_DAY,
} from "../src/internal/computedCalendar/khmerLunar";
import {
  TIBETAN_CALENDAR,
  tibetanFieldsAt,
} from "../src/internal/computedCalendar/tibetan";
import {
  HINDU_LUNISOLAR_CALENDAR,
  HINDU_PURNIMANTA_CALENDAR,
  hinduLunisolarFieldsAt,
} from "../src/internal/computedCalendar/hinduLunisolar";
import { hinduSolarCalendarOf } from "../src/internal/computedCalendar/hinduSolar";
import { BIKRAM_SAMBAT } from "../src/internal/computedCalendar/bikramSambat";
import {
  NEPAL_SAMBAT_CALENDAR,
  nepalSambatFieldsAt,
} from "../src/internal/computedCalendar/nepalSambat";
import { decodeTithiMonths } from "../src/internal/lunisolar/tithiMonthTable";
import {
  HINDU_LEAP_MONTHS,
  HINDU_LUNAR_MONTHS,
} from "../src/internal/lunisolar/hinduLunisolarMonths";
import {
  NEPAL_SAMBAT_LEAP_MONTHS,
  NEPAL_SAMBAT_MONTHS,
} from "../src/internal/lunisolar/nepalSambatMonths";
import { islamicCrescentCalendar } from "../src/internal/computedCalendar/islamicCrescent/calendar";
import { resetMonthStartCache } from "../src/internal/computedCalendar/islamicCrescent/monthStarts";
import { isoDateString } from "../src/internal/epochDay";
import {
  GLOBAL_TOPOCENTRIC,
  KUALA_LUMPUR,
} from "../src/test/computedCalendar/islamicCrescentCriteria";
import type { CrescentCriterion, CrescentMonthStart } from "../src/types";
import { bench } from "./fixtures";

/* Every Julian contract member is O(1), so every row below must be flat. */
const JULIAN: ComputedCalendar = JULIAN_CALENDAR;

const ZERO = { years: 0, months: 0, weeks: 0, days: 0 };
const START = JULIAN.epochDayOf(2000, 1, 15);

describe("computed calendar core", () => {
  // Loop bound: none; every contract member is O(1).
  bench(
    "computedDateAdd, 1 month",
    () => {
      computedDateAdd(JULIAN, START, { ...ZERO, months: 1 }, "constrain");
    },
    { time: 500 },
  );
  bench(
    "computedDateAdd, 10 years",
    () => {
      computedDateAdd(JULIAN, START, { ...ZERO, years: 10 }, "constrain");
    },
    { time: 500 },
  );
  for (const [label, from, to] of [
    ["1 day", START, START + 1],
    ["1 year", START, START + 365],
    ["10 years", START, START + 3650],
    // Temporal's whole range, about 547 000 years.
    ["full range", MIN_EPOCH_DAY, MAX_EPOCH_DAY],
  ] as const) {
    bench(
      `computedDateUntil, year, ${label}`,
      () => {
        computedDateUntil(JULIAN, from, to, "year");
      },
      { time: 500 },
    );
  }
});

/* Revised Julian members are all O(1) too: flat rows only. */
const REVISED: ComputedCalendar = REVISED_JULIAN_CALENDAR;
const REVISED_START = REVISED.epochDayOf(2000, 1, 15);

describe("Revised Julian core", () => {
  // Loop bound: none; the estimate needs at most one correction.
  for (const [label, day] of [
    ["2024", REVISED.epochDayOf(2024, 6, 1)],
    ["+275760", MAX_EPOCH_DAY],
  ] as const) {
    bench(
      `revisedJulianFieldsAt, ${label}`,
      () => {
        revisedJulianFieldsAt(day);
      },
      { time: 500 },
    );
  }
  for (const [label, from, to] of [
    ["1 day", REVISED_START, REVISED_START + 1],
    ["full range", MIN_EPOCH_DAY, MAX_EPOCH_DAY],
  ] as const) {
    bench(
      `Revised Julian computedDateUntil, year, ${label}`,
      () => {
        computedDateUntil(REVISED, from, to, "year");
      },
      { time: 500 },
    );
  }
});

/* Armenian members are closed formulas: every row below must be flat. */
const ARMENIAN: ComputedCalendar = ARMENIAN_CALENDAR;
const ARMENIAN_START = ARMENIAN.epochDayOf(1476, 6, 1);

describe("Armenian core", () => {
  // Loop bound: none; every member is O(1).
  for (const [label, day] of [
    ["1970", 0],
    ["-271821", MIN_EPOCH_DAY],
    ["+275760", MAX_EPOCH_DAY],
  ] as const) {
    bench(
      `armenianFieldsAt, ${label}`,
      () => {
        armenianFieldsAt(day);
      },
      { time: 500 },
    );
  }
  bench(
    "Armenian computedDateAdd, 200000 years",
    () => {
      computedDateAdd(
        ARMENIAN,
        ARMENIAN_START,
        { ...ZERO, years: 200_000 },
        "constrain",
      );
    },
    { time: 500 },
  );
  bench(
    "Armenian computedDateAdd, 2000000 months",
    () => {
      computedDateAdd(
        ARMENIAN,
        ARMENIAN_START,
        { ...ZERO, months: 2_000_000 },
        "constrain",
      );
    },
    { time: 500 },
  );
  bench(
    "Armenian computedDateUntil, month, full range",
    () => {
      computedDateUntil(ARMENIAN, MIN_EPOCH_DAY, MAX_EPOCH_DAY, "month");
    },
    { time: 500 },
  );
});

/*
 * Baháʼí members read the Sun. Bounds: a year start tries at most four dates (19 to 22 March) of
 * five Sun positions each, four of them for the sunset, and each Sun position sums 134 solar terms;
 * a year start is computed once and kept. A date reads at most three year starts, so at most three years per call.
 */
const BAHAI: ComputedCalendar = BAHAI_CALENDAR;
const BAHAI_DAY = BAHAI.epochDayOf(183, 1, 1);
const BAHAI_YEAR_DAYS = 365;
const BAHAI_YEARS = 190;

describe("Baháʼí core", () => {
  // Loop bound: at most four tries per year start, 134 terms per Sun position.
  bench(
    "bahaiFieldsAt, same day again",
    () => {
      bahaiFieldsAt(BAHAI_DAY);
    },
    { time: 500 },
  );
  let cycle = 0;
  bench(
    "bahaiFieldsAt, cycling through all 190 years",
    () => {
      bahaiFieldsAt(
        BAHAI_FIRST_EPOCH_DAY + (cycle++ % BAHAI_YEARS) * BAHAI_YEAR_DAYS + 100,
      );
    },
    { time: 500 },
  );
  // `nawRuzEpochDay` keeps each year start, so a repeat call is a read. This row does the work of
  // one uncached start that takes all four tries: 20 Sun positions.
  bench(
    "year start without the memo, 1 year (four tries)",
    () => {
      for (let day = BAHAI_DAY; day < BAHAI_DAY + 4; day++) {
        sunPositionAt(tehranSunsetUT(day));
      }
    },
    { time: 500 },
  );
  for (const [label, years] of [
    ["1 year", 1],
    ["189 years", 189],
  ] as const) {
    bench(
      `Baháʼí computedDateAdd, ${label}`,
      () => {
        computedDateAdd(
          BAHAI,
          BAHAI_FIRST_EPOCH_DAY + 100,
          { ...ZERO, years },
          "constrain",
        );
      },
      { time: 500 },
    );
  }
  for (const [label, to, unit] of [
    ["month: 1 day", BAHAI_DAY + 1, "month"],
    ["month: 1 year", BAHAI_DAY + BAHAI_YEAR_DAYS, "month"],
    ["month: full range", BAHAI_LAST_EPOCH_DAY, "month"],
  ] as const) {
    bench(
      `Baháʼí computedDateUntil, ${label}`,
      () => {
        computedDateUntil(
          BAHAI,
          label === "month: full range" ? BAHAI_FIRST_EPOCH_DAY : BAHAI_DAY,
          to,
          unit,
        );
      },
      { time: 500 },
    );
  }
  // Loop bound: four new moons at most and two sunsets once the year start is known.
  bench(
    "birthOfTheBab, 1 year",
    () => {
      birthOfTheBabEpochDay(200);
    },
    { time: 500 },
  );
});

/*
 * Vietnamese years come from a table or from mean motion. The three field rows and the year row are
 * flat. The two month rows grow with the years crossed, as they do for `chinese`.
 */
const VIETNAMESE: ComputedCalendar = VIETNAMESE_CALENDAR;
const VIETNAMESE_START = VIETNAMESE.epochDayOf(2026, 11, 12);

describe("Vietnamese core", () => {
  // Loop bound: the month rows read each year between the two dates once.
  for (const [label, day] of [
    ["1970", 0],
    ["-271821", MIN_EPOCH_DAY],
    ["+275760", MAX_EPOCH_DAY],
  ] as const) {
    bench(
      `vietnameseFieldsAt, ${label}`,
      () => {
        vietnameseFieldsAt(day);
      },
      { time: 500 },
    );
  }
  bench(
    "Vietnamese computedDateAdd, 200000 years",
    () => {
      computedDateAdd(
        VIETNAMESE,
        VIETNAMESE_START,
        { ...ZERO, years: 200_000 },
        "constrain",
      );
    },
    { time: 500 },
  );
  bench(
    "Vietnamese computedDateAdd, 2000000 months",
    () => {
      computedDateAdd(
        VIETNAMESE,
        VIETNAMESE_START,
        { ...ZERO, months: 2_000_000 },
        "constrain",
      );
    },
    { time: 500 },
  );
  bench(
    "Vietnamese computedDateUntil, month, full range",
    () => {
      computedDateUntil(VIETNAMESE, MIN_EPOCH_DAY, MAX_EPOCH_DAY, "month");
    },
    { time: 500 },
  );
});

/*
 * Burmese years come from closed formulas: a year reads at most four watat checks, a date at most
 * three years, and the month members read a fixed number of years whatever the span. Every row
 * below must be flat, the month rows included.
 */
const BURMESE: ComputedCalendar = BURMESE_CALENDAR;
const BURMESE_START = BURMESE.epochDayOf(1388, 10, 12);

describe("Burmese core", () => {
  // Loop bound: three years back at most to the previous watat year; one correction each way in balanceMonth.
  for (const [label, day] of [
    ["1970", 0],
    ["1855-04-15", BURMESE_FIRST_EPOCH_DAY],
    ["+275760", MAX_EPOCH_DAY],
  ] as const) {
    bench(
      `burmeseFieldsAt, ${label}`,
      () => {
        burmeseFieldsAt(day);
      },
      { time: 500 },
    );
  }
  bench(
    "Burmese computedDateAdd, 200000 years",
    () => {
      computedDateAdd(
        BURMESE,
        BURMESE_START,
        { ...ZERO, years: 200_000 },
        "constrain",
      );
    },
    { time: 500 },
  );
  bench(
    "Burmese computedDateAdd, 2000000 months",
    () => {
      computedDateAdd(
        BURMESE,
        BURMESE_START,
        { ...ZERO, months: 2_000_000 },
        "constrain",
      );
    },
    { time: 500 },
  );
  bench(
    "Burmese computedDateUntil, month, full range",
    () => {
      computedDateUntil(
        BURMESE,
        BURMESE_FIRST_EPOCH_DAY,
        MAX_EPOCH_DAY,
        "month",
      );
    },
    { time: 500 },
  );
});

/*
 * Tibetan and Mongolian share one core, so one of them is enough here. Months come from a closed
 * formula and a day from the true dates of a few lunar days: every row below must be flat.
 */
const TIBETAN: ComputedCalendar = TIBETAN_CALENDAR;
/** 2025-02-28, New Year of 2025: ordinal month 1, day key 2. */
const TIBETAN_START = TIBETAN.epochDayOf(2025, 1, 2);

describe("Tibetan core", () => {
  // Loop bound: a month skips two day numbers and repeats two at most, so two corrections each way.
  for (const [label, day] of [
    ["2025", TIBETAN_START],
    ["+275760", MAX_EPOCH_DAY],
  ] as const) {
    bench(
      `tibetanFieldsAt, ${label}`,
      () => {
        tibetanFieldsAt(day);
      },
      { time: 500 },
    );
  }
  for (const [label, duration] of [
    ["1 month", { ...ZERO, months: 1 }],
    ["10 years", { ...ZERO, years: 10 }],
  ] as const) {
    bench(
      `Tibetan computedDateAdd, ${label}`,
      () => {
        computedDateAdd(TIBETAN, TIBETAN_START, duration, "constrain");
      },
      { time: 500 },
    );
  }
  for (const [label, from, to] of [
    ["1 day", TIBETAN_START, TIBETAN_START + 1],
    ["1 year", TIBETAN_START, TIBETAN_START + 365],
    ["10 years", TIBETAN_START, TIBETAN_START + 3650],
    ["full range", TIBETAN.firstEpochDay, MAX_EPOCH_DAY],
  ] as const) {
    bench(
      `Tibetan computedDateUntil, year, ${label}`,
      () => {
        computedDateUntil(TIBETAN, from, to, "year");
      },
      { time: 500 },
    );
  }
});

/* Maya members are closed formulas: every row below must be flat, the three lookups included. */
const MAYA_EPOCH_DAY = mayaEpochDayOf(584_283) ?? 0;
const MAYA_TZOLKIN = { number: 4, name: 20 };
const MAYA_HAAB = { month: 18, day: 8 };

describe("Maya core", () => {
  // Loop bound: none; every member is O(1).
  for (const [label, day] of [
    ["1970", 0],
    ["-271821", MIN_EPOCH_DAY],
    ["+275760", MAX_EPOCH_DAY],
  ] as const) {
    const n = day - MAYA_EPOCH_DAY;
    const longCount = formatMayaLongCount(mayaLongCountAt(n));
    const rows: [string, () => unknown][] = [
      ["mayaLongCountAt", () => mayaLongCountAt(n)],
      ["parseMayaLongCount", () => parseMayaLongCount(longCount)],
      ["mayaTzolkinAt", () => mayaTzolkinAt(n)],
      ["mayaHaabAt", () => mayaHaabAt(n)],
      ["mayaTzolkinOnOrBefore", () => mayaTzolkinOnOrBefore(MAYA_TZOLKIN, n)],
      ["mayaHaabOnOrBefore", () => mayaHaabOnOrBefore(MAYA_HAAB, n)],
      [
        "mayaCalendarRoundOnOrBefore",
        () => mayaCalendarRoundOnOrBefore(MAYA_TZOLKIN, MAYA_HAAB, n),
      ],
    ];
    for (const [name, run] of rows) {
      bench(
        `${name}, ${label}`,
        () => {
          run();
        },
        { time: 500 },
      );
    }
  }
});

/* The Pawukon members are closed formulas: every row below must be flat. */
const PAWUKON_POSITION = { wuku: 11, dayOfWeek: 3 } as const;

describe("Pawukon core", () => {
  // Loop bound: none; every member is O(1).
  for (const [label, day] of [
    ["1970", 0],
    ["-271821", MIN_EPOCH_DAY],
    ["+275760", MAX_EPOCH_DAY],
  ] as const) {
    const rows: [string, () => unknown][] = [
      ["pawukonAt", () => pawukonAt(day)],
      ["pawukonOnOrBefore", () => pawukonOnOrBefore(PAWUKON_POSITION, day)],
      ["pawukonOnOrAfter", () => pawukonOnOrAfter(PAWUKON_POSITION, day)],
    ];
    for (const [name, run] of rows) {
      bench(
        `${name}, ${label}`,
        () => {
          run();
        },
        { time: 500 },
      );
    }
  }
});

/*
 * Japanese lunisolar years are table reads. A field row costs at most 13 steps, by the date's month
 * in its year and never by the year itself; the year row is flat. The two month rows grow with the
 * years crossed. A month count past the table is refused where the table ends, after at most 215
 * year reads.
 */
const KYUREKI = japaneseLunisolarCalendarOf("leap-month-11")!;
const KYUREKI_FIRST = KYUREKI.firstEpochDay;

describe("Japanese lunisolar core", () => {
  // Loop bound: the month rows read each table year between the two dates once, 215 at most.
  for (const [label, day] of [
    ["1888-02-12", KYUREKI_FIRST],
    ["2026-12-23", KYUREKI.epochDayOf(2026, 11, 15)],
    ["2103-02-06", KYUREKI.lastEpochDay],
  ] as const) {
    bench(
      `Japanese lunisolar fieldsAt, ${label}`,
      () => {
        KYUREKI.fieldsAt(day);
      },
      { time: 500 },
    );
  }
  for (const [label, duration] of [
    ["200 years", { ...ZERO, years: 200 }],
    ["2400 months", { ...ZERO, months: 2400 }],
  ] as const) {
    bench(
      `Japanese lunisolar computedDateAdd, ${label}`,
      () => {
        computedDateAdd(KYUREKI, KYUREKI_FIRST, duration, "constrain");
      },
      { time: 500 },
    );
  }
  bench(
    "Japanese lunisolar computedDateAdd, 1e9 months, refused",
    () => {
      try {
        computedDateAdd(
          KYUREKI,
          KYUREKI_FIRST,
          { ...ZERO, months: 1_000_000_000 },
          "constrain",
        );
      } catch {
        // Past the end of the table.
      }
    },
    { time: 500 },
  );
  bench(
    "Japanese lunisolar computedDateUntil, month, full range",
    () => {
      computedDateUntil(KYUREKI, KYUREKI_FIRST, KYUREKI.lastEpochDay, "month");
    },
    { time: 500 },
  );
});

/*
 * The Thai, Lao and Khmer years come from closed formulas and share one core: a date steps back at
 * most one year in `fieldsInYears`, and `balanceMonth` corrects its estimate by at most one step.
 * Every row below must be flat. The long spans run on the Khmer calendar alone.
 */
const SOUTHEAST_ASIAN_DAY = epochDayOf(2026, 12, 22);
const KHMER: ComputedCalendar = KHMER_LUNAR_CALENDAR;

describe("Southeast Asian lunar core", () => {
  // Loop bound: one step back in fieldsInYears, one step in balanceMonth.
  for (const [name, calendar, firstDay] of [
    ["Thai", THAI_LUNAR_CALENDAR, THAI_LUNAR_FIRST_EPOCH_DAY],
    ["Lao", LAO_LUNAR_CALENDAR, LAO_LUNAR_FIRST_EPOCH_DAY],
    ["Khmer", KHMER_LUNAR_CALENDAR, KHMER_LUNAR_FIRST_EPOCH_DAY],
  ] as const) {
    for (const [label, day] of [
      ["first day", firstDay],
      ["2026-12-22", SOUTHEAST_ASIAN_DAY],
      ["+275760", MAX_EPOCH_DAY],
    ] as const) {
      bench(
        `${name} lunar fieldsAt, ${label}`,
        () => {
          calendar.fieldsAt(day);
        },
        { time: 500 },
      );
    }
  }
  bench(
    "Khmer computedDateAdd, 200000 years",
    () => {
      computedDateAdd(
        KHMER,
        SOUTHEAST_ASIAN_DAY,
        { ...ZERO, years: 200_000 },
        "constrain",
      );
    },
    { time: 500 },
  );
  bench(
    "Khmer computedDateAdd, 2000000 months",
    () => {
      computedDateAdd(
        KHMER,
        SOUTHEAST_ASIAN_DAY,
        { ...ZERO, months: 2_000_000 },
        "constrain",
      );
    },
    { time: 500 },
  );
  bench(
    "Khmer computedDateUntil, month, full range",
    () => {
      computedDateUntil(
        KHMER,
        KHMER_LUNAR_FIRST_EPOCH_DAY,
        MAX_EPOCH_DAY,
        "month",
      );
    },
    { time: 500 },
  );
});

const BANGLA: ComputedCalendar = BANGLA_RULES["2019"];
const BANGLA_DAY = epochDayOf(2026, 12, 23);
const SHAHENSHAHI = ZOROASTRIAN_VARIANTS.shahenshahi;
const ZOROASTRIAN_DAY = epochDayOf(2026, 12, 26);

describe("Bangla core", () => {
  // Loop bound: none; every member is O(1), so every row below must be flat.
  for (const [label, day] of [
    ["-271821", MIN_EPOCH_DAY],
    ["2026-12-23", BANGLA_DAY],
    ["+275760", MAX_EPOCH_DAY],
  ] as const) {
    bench(
      `Bangla 2019 fieldsAt, ${label}`,
      () => {
        BANGLA.fieldsAt(day);
      },
      { time: 500 },
    );
  }
  bench(
    "Bangla 1988 fieldsAt, 2026-12-23",
    () => {
      BANGLA_RULES["1988"].fieldsAt(BANGLA_DAY);
    },
    { time: 500 },
  );
  bench(
    "Bangla computedDateAdd, 200000 years",
    () => {
      computedDateAdd(
        BANGLA,
        BANGLA_DAY,
        { ...ZERO, years: 200_000 },
        "constrain",
      );
    },
    { time: 500 },
  );
  bench(
    "Bangla computedDateAdd, 2000000 months",
    () => {
      computedDateAdd(
        BANGLA,
        BANGLA_DAY,
        { ...ZERO, months: 2_000_000 },
        "constrain",
      );
    },
    { time: 500 },
  );
  bench(
    "Bangla computedDateUntil, month, full range",
    () => {
      computedDateUntil(BANGLA, MIN_EPOCH_DAY, MAX_EPOCH_DAY, "month");
    },
    { time: 500 },
  );
});

describe("Zoroastrian core", () => {
  // Loop bound: none; every member is O(1), so every row below must be flat.
  for (const [label, day] of [
    ["-271821", MIN_EPOCH_DAY],
    ["2026-12-26", ZOROASTRIAN_DAY],
    ["+275760", MAX_EPOCH_DAY],
  ] as const) {
    bench(
      `Zoroastrian shahenshahi fieldsAt, ${label}`,
      () => {
        SHAHENSHAHI.fieldsAt(day);
      },
      { time: 500 },
    );
    bench(
      `Zoroastrian fasli fieldsAt, ${label}`,
      () => {
        ZOROASTRIAN_VARIANTS.fasli.fieldsAt(day);
      },
      { time: 500 },
    );
  }
  bench(
    "Zoroastrian computedDateAdd, 200000 years",
    () => {
      computedDateAdd(
        SHAHENSHAHI,
        ZOROASTRIAN_DAY,
        { ...ZERO, years: 200_000 },
        "constrain",
      );
    },
    { time: 500 },
  );
  bench(
    "Zoroastrian computedDateAdd, 2600000 months",
    () => {
      computedDateAdd(
        SHAHENSHAHI,
        ZOROASTRIAN_DAY,
        { ...ZERO, months: 2_600_000 },
        "constrain",
      );
    },
    { time: 500 },
  );
  bench(
    "Zoroastrian computedDateUntil, month, full range",
    () => {
      computedDateUntil(SHAHENSHAHI, MIN_EPOCH_DAY, MAX_EPOCH_DAY, "month");
    },
    { time: 500 },
  );
});

const NANAKSHAHI: ComputedCalendar = NANAKSHAHI_CALENDAR;
const NANAKSHAHI_DAY = epochDayOf(2026, 12, 26);

describe("Nanakshahi core", () => {
  // Loop bound: none; every member is O(1), so every row below must be flat.
  for (const [label, day] of [
    ["-271821", MIN_EPOCH_DAY],
    ["2026-12-26", NANAKSHAHI_DAY],
    ["+275760", MAX_EPOCH_DAY],
  ] as const) {
    bench(
      `Nanakshahi fieldsAt, ${label}`,
      () => {
        NANAKSHAHI.fieldsAt(day);
      },
      { time: 500 },
    );
  }
  bench(
    "Nanakshahi computedDateAdd, 200000 years",
    () => {
      computedDateAdd(
        NANAKSHAHI,
        NANAKSHAHI_DAY,
        { ...ZERO, years: 200_000 },
        "constrain",
      );
    },
    { time: 500 },
  );
  bench(
    "Nanakshahi computedDateAdd, 2000000 months",
    () => {
      computedDateAdd(
        NANAKSHAHI,
        NANAKSHAHI_DAY,
        { ...ZERO, months: 2_000_000 },
        "constrain",
      );
    },
    { time: 500 },
  );
  bench(
    "Nanakshahi computedDateUntil, month, full range",
    () => {
      computedDateUntil(NANAKSHAHI, MIN_EPOCH_DAY, MAX_EPOCH_DAY, "month");
    },
    { time: 500 },
  );
});

/*
 * Islamic months by crescent criteria are computed from the Sun and the Moon and kept per criterion.
 * Every row builds the calendar, as a public call does. Reading a date computes the months it touches;
 * adding also computes both ends of the range. Once those are kept, cost does not grow with the date or the span.
 */
const CRESCENT_YEARS = 194;
const CRESCENT_YEAR_DAYS = 354.367;

/** `criterion` with `count` places: observing places, or the places of a global extension. */
function withPlaces(
  criterion: CrescentCriterion,
  count: number,
): CrescentCriterion {
  const listOf = (places: readonly { latitude: number; longitude: number }[]) =>
    Array.from({ length: count }, (_, index) => ({
      latitude: places[index % places.length].latitude,
      longitude: places[index % places.length].longitude - index / 10,
    }));

  return criterion.kind === "place"
    ? { ...criterion, places: listOf(criterion.places) }
    : {
        ...criterion,
        extension: {
          ...criterion.extension!,
          places: listOf(criterion.extension!.places),
        },
      };
}

describe("Islamic crescent core", () => {
  // Loop bound: at most 288 months of look-back per month start, 18 at these places; one read per
  // supplied start. An altitude above 5 or an elongation above 20 adds 2,617 months, once.
  for (const [name, criterion] of [
    ["Kuala Lumpur", KUALA_LUMPUR],
    ["global topocentric", GLOBAL_TOPOCENTRIC],
  ] as const) {
    const calendarOf = (monthStarts?: CrescentMonthStart[]) =>
      islamicCrescentCalendar(criterion, monthStarts && { monthStarts });
    const calendar = calendarOf();
    const start = calendar.epochDayOf(1447, 6, 1);

    bench(
      `${name} fieldsAt, same day again`,
      () => {
        calendarOf().fieldsAt(start);
      },
      { time: 500 },
    );
    let cycle = 0;
    bench(
      `${name} fieldsAt, cycling through all 194 years`,
      () => {
        const years = cycle++ % CRESCENT_YEARS;
        calendarOf().fieldsAt(
          calendar.firstEpochDay + Math.floor(years * CRESCENT_YEAR_DAYS) + 100,
        );
      },
      { time: 500 },
    );
    bench(
      `${name} fieldsAt, empty cache`,
      () => {
        resetMonthStartCache();
        calendarOf().fieldsAt(start);
      },
      { time: 500 },
    );
    for (const count of [1, 4, 16]) {
      const placed = withPlaces(criterion, count);
      bench(
        `${name} fieldsAt, empty cache, places: ${count}`,
        () => {
          resetMonthStartCache();
          islamicCrescentCalendar(placed, undefined).fieldsAt(start);
        },
        { time: 500 },
      );
    }
    for (const [label, duration] of [
      ["1 month", { ...ZERO, months: 1 }],
      ["10 years", { ...ZERO, years: 10 }],
    ] as const) {
      bench(
        `${name} computedDateAdd, ${label}`,
        () => {
          computedDateAdd(calendarOf(), start, duration, "constrain");
        },
        { time: 500 },
      );
    }
    for (const [label, from, to] of [
      ["1 day", start, start + 1],
      ["1 year", start, start + 354],
      ["10 years", start, start + 3544],
      ["full range", calendar.firstEpochDay, calendar.lastEpochDay],
    ] as const) {
      bench(
        `${name} computedDateUntil, year, ${label}`,
        () => {
          computedDateUntil(calendarOf(), from, to, "year");
        },
        { time: 500 },
      );
    }
    for (const count of [1, 100]) {
      // The computed starts of `count` months from Muharram 1447, supplied back.
      const supplied = Array.from({ length: count }, (_, index) => {
        const year = 1447 + Math.floor(index / 12);
        const month = (index % 12) + 1;

        return {
          year,
          monthCode: `M${String(month).padStart(2, "0")}`,
          start: isoDateString(calendar.epochDayOf(year, month, 1)),
        };
      });
      bench(
        `${name} fieldsAt, supplied starts: ${count}`,
        () => {
          calendarOf(supplied).fieldsAt(start);
        },
        { time: 500 },
      );
    }
  }
});

/**
 * The groups below read packed month tables. A fields read finds its month by estimate and each
 * year by table index, so every row of a group must be flat, the first and last day included.
 */
function tableCalendarRows(
  name: string,
  calendar: ComputedCalendar,
  fieldsAt: (epochDay: number) => unknown,
  adds: ReadonlyArray<
    readonly [string, { years: number } | { months: number }]
  >,
  untils: ReadonlyArray<readonly [string, number, number]>,
  dates: readonly string[],
) {
  for (const date of dates) {
    const [year, month, day] = date.split("-").map(Number);
    const epochDay = epochDayOf(year, month, day);
    bench(
      `${name} fieldsAt, ${date}`,
      () => {
        fieldsAt(epochDay);
      },
      { time: 500 },
    );
  }
  for (const [label, duration] of adds) {
    bench(
      `${name} computedDateAdd, ${label}`,
      () => {
        computedDateAdd(
          calendar,
          calendar.firstEpochDay,
          { ...ZERO, ...duration },
          "constrain",
        );
      },
      { time: 500 },
    );
  }
  for (const [label, from, to] of untils) {
    bench(
      `${name} computedDateUntil, month, ${label}`,
      () => {
        computedDateUntil(calendar, from, to, "month");
      },
      { time: 500 },
    );
  }
}

/** One month from the first day, and the calendar's whole range. */
function untilRows(
  calendar: ComputedCalendar,
): ReadonlyArray<readonly [string, number, number]> {
  return [
    ["1 month", calendar.firstEpochDay, calendar.firstEpochDay + 30],
    ["full range", calendar.firstEpochDay, calendar.lastEpochDay],
  ];
}

const HINDU_ADDS = [
  ["1 month", { months: 1 }],
  ["1,200 months", { months: 1200 }],
  ["1 year", { years: 1 }],
  ["100 years", { years: 100 }],
] as const;

describe("computed calendar: Hindu lunisolar", () => {
  // Loop bound: none; every member is O(1) on a table of 1,739 months.
  tableCalendarRows(
    "hindu lunisolar",
    HINDU_LUNISOLAR_CALENDAR,
    (epochDay) => hinduLunisolarFieldsAt(epochDay, "shaka-amanta"),
    HINDU_ADDS,
    untilRows(HINDU_LUNISOLAR_CALENDAR),
    ["1983-04-14", "2026-12-24", "2123-03-27"],
  );
  // Full-moon months, a view over the same table: flat too.
  bench(
    "hindu lunisolar, vikram-purnimanta add 1 year and until, full range",
    () => {
      const calendar = HINDU_PURNIMANTA_CALENDAR;
      computedDateAdd(
        calendar,
        calendar.firstEpochDay,
        { ...ZERO, years: 1 },
        "constrain",
      );
      computedDateUntil(
        calendar,
        calendar.firstEpochDay,
        calendar.lastEpochDay,
        "year",
      );
    },
    { time: 500 },
  );
});

describe("computed calendar: Hindu solar", () => {
  // Loop bound: none; every member is O(1) on a table of 1,685 months.
  const calendar = hinduSolarCalendarOf("bengali")!;
  tableCalendarRows(
    "hindu solar",
    calendar,
    (epochDay) => calendar.fieldsAt(epochDay),
    HINDU_ADDS,
    untilRows(calendar),
    ["1983-04-15", "2026-12-24", "2123-03-27"],
  );
});

describe("computed calendar: Bikram Sambat", () => {
  // Loop bound: none; every member is O(1) on a table of 2,160 months.
  tableCalendarRows(
    "bikram sambat",
    BIKRAM_SAMBAT,
    (epochDay) => BIKRAM_SAMBAT.fieldsAt(epochDay),
    [
      ["1 month", { months: 1 }],
      ["2,148 months", { months: 2148 }],
    ],
    untilRows(BIKRAM_SAMBAT),
    ["1943-04-14", "2123-04-15"],
  );
});

describe("computed calendar: Nepal Sambat", () => {
  // Loop bound: none; every member is O(1) on a table of 44 months.
  tableCalendarRows(
    "nepal sambat",
    NEPAL_SAMBAT_CALENDAR,
    nepalSambatFieldsAt,
    [
      ["1 month", { months: 1 }],
      ["36 months", { months: 36 }],
    ],
    untilRows(NEPAL_SAMBAT_CALENDAR),
    ["2025-04-14", "2028-10-18"],
  );
});

describe("computed calendar: tithi month tables, first use", () => {
  // Loop bound: the table's months, a fixed 1,739 and 44, then 1,685 and 2,160. Each is decoded once.
  bench(
    "hindu lunisolar, decode",
    () => {
      decodeTithiMonths(HINDU_LUNAR_MONTHS, HINDU_LEAP_MONTHS, 0, 1905, 1);
    },
    { time: 500 },
  );
  bench(
    "nepal sambat, decode",
    () => {
      decodeTithiMonths(
        NEPAL_SAMBAT_MONTHS,
        NEPAL_SAMBAT_LEAP_MONTHS,
        0,
        1145,
        6,
      );
    },
    { time: 500 },
  );
  // These two decode inside their getter's first call, so each run loads the module afresh. The
  // "module load" row is that load alone: a decode is the difference between a pair of rows.
  for (const [name, decode] of [
    ["hindu solar, module load", false],
    ["hindu solar, module load and decode", true],
  ] as const) {
    bench(
      name,
      async () => {
        vi.resetModules();
        const table =
          await import("../src/internal/lunisolar/hinduSolarMonths");
        if (decode) table.hinduSolarMonths();
      },
      { time: 500 },
    );
  }
  for (const [name, decode] of [
    ["bikram sambat, module load", false],
    ["bikram sambat, module load and decode", true],
  ] as const) {
    bench(
      name,
      async () => {
        vi.resetModules();
        const table =
          await import("../src/internal/lunisolar/bikramSambatMonths");
        if (decode) table.bikramSambatMonths();
      },
      { time: 500 },
    );
  }
});

const { asapon: ASAPON, aboge: ABOGE } = JAVANESE_CALENDARS;
const JAVANESE_DAY = epochDayOf(2026, 12, 27);

describe("Javanese core", () => {
  // Loop bound: none; every member is O(1), so every row below must be flat.
  for (const [label, calendar, day] of [
    ["asapon, first day", ASAPON, ASAPON.firstEpochDay],
    ["asapon, 2026-12-27", ASAPON, JAVANESE_DAY],
    ["asapon, last day", ASAPON, ASAPON.lastEpochDay],
    ["aboge, last day", ABOGE, ABOGE.lastEpochDay],
  ] as const) {
    bench(
      `Javanese fieldsAt, ${label}`,
      () => {
        calendar.fieldsAt(day);
      },
      { time: 500 },
    );
  }
  bench(
    "Javanese computedDateAdd, 200000 years",
    () => {
      computedDateAdd(
        ABOGE,
        JAVANESE_DAY,
        { ...ZERO, years: 200_000 },
        "constrain",
      );
    },
    { time: 500 },
  );
  bench(
    "Javanese computedDateAdd, 2000000 months",
    () => {
      computedDateAdd(
        ABOGE,
        JAVANESE_DAY,
        { ...ZERO, months: 2_000_000 },
        "constrain",
      );
    },
    { time: 500 },
  );
  bench(
    "Javanese computedDateUntil, year, the whole of aboge",
    () => {
      computedDateUntil(ABOGE, ABOGE.firstEpochDay, ABOGE.lastEpochDay, "year");
    },
    { time: 500 },
  );
});

const TUESDAY_KLIWON = { dayOfWeek: 2, pasaran: 5 } as const;

describe("Javanese weton", () => {
  // Loop bound: none; every member is O(1), so every row below must be flat.
  for (const [label, day] of [
    ["1970", 0],
    ["-271821", MIN_EPOCH_DAY],
    ["+275760", MAX_EPOCH_DAY],
  ] as const) {
    const rows: [string, () => unknown][] = [
      ["wetonAt", () => wetonAt(day)],
      ["wetonDayFrom back", () => wetonDayFrom(TUESDAY_KLIWON, day, -1)],
      ["wetonDayFrom forward", () => wetonDayFrom(TUESDAY_KLIWON, day, 1)],
    ];
    for (const [name, run] of rows) {
      bench(
        `${name}, ${label}`,
        () => {
          run();
        },
        { time: 500 },
      );
    }
  }
});

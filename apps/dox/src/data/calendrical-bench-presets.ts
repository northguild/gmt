/**
 * The Calendrical Arithmetic Bench's presets: a start date, an operation, the amounts as typed,
 * `overflow`, the diff-back unit and a regionless locale. Every date carries its year, and every
 * result a description names was read from the library. A description names no body or country.
 */
import type {
  BenchOp,
  BenchOverflow,
  BenchUnit,
} from "~/lib/calendrical-bench-options";

export interface BenchPreset {
  id: string;
  label: string;
  description: string;
  /** An ISO date. */
  start: string;
  op: BenchOp;
  /** The amounts as a reader types them; `""` leaves a unit out. */
  years: string;
  months: string;
  weeks: string;
  days: string;
  overflow: BenchOverflow;
  unit: BenchUnit;
  locale: string;
}

export const BENCH_PRESETS: readonly BenchPreset[] = [
  {
    id: "leap-day-plus-year",
    label: "29 February 2100 in the Julian calendar, + 1 year, constrain",
    description:
      "14 March 2100 is 29 February in the Julian calendar. Adding a year there lands on 28 February 2101, which is 14 March 2101 in ISO, the same day plain ISO arithmetic gives.",
    start: "2100-03-14",
    op: "add",
    years: "1",
    months: "",
    weeks: "",
    days: "",
    overflow: "constrain",
    unit: "days",
    locale: "en",
  },
  {
    id: "leap-day-reject",
    label: "29 February 2100 in the Julian calendar, + 1 year, reject",
    description:
      "The same sum with reject: the Julian calendar has no 29 February in 2101, so it has no date, while the ISO and Revised Julian calendars answer.",
    start: "2100-03-14",
    op: "add",
    years: "1",
    months: "",
    weeks: "",
    days: "",
    overflow: "reject",
    unit: "days",
    locale: "en",
  },
  {
    id: "month-end-plus-month",
    label: "31 January 2024, + 1 month",
    description:
      "ISO clamps 31 January plus a month to 29 February. The Julian calendar names that start 18 January, so it ends on 18 February, which is 2 March in ISO.",
    start: "2024-01-31",
    op: "add",
    years: "",
    months: "1",
    weeks: "",
    days: "",
    overflow: "constrain",
    unit: "days",
    locale: "en",
  },
  {
    id: "parted-minus-day",
    label: "1 March 2800, − 1 day",
    description:
      "One day before 1 March 2800 is 29 February in ISO, and the Revised Julian calendar writes the same day as 1 March: the two calendars have parted.",
    start: "2800-03-01",
    op: "subtract",
    years: "",
    months: "",
    weeks: "",
    days: "1",
    overflow: "constrain",
    unit: "days",
    locale: "en",
  },
  {
    id: "every-unit",
    label:
      "1 January 2024, + 1 year 2 months 3 weeks 4 days, diff back in days",
    description:
      "Every unit at once. The result is 26 March 2025 in ISO and 29 March 2025 in the Julian calendar, and each calendar counts its own days back.",
    start: "2024-01-01",
    op: "add",
    years: "1",
    months: "2",
    weeks: "3",
    days: "4",
    overflow: "constrain",
    unit: "days",
    locale: "en",
  },
  {
    id: "armenian-m12-plus-month",
    label:
      "Month code M12, day 30, year 1475 in the Armenian calendar, + 1 month, constrain",
    description:
      "15 July 2026 is month code M12, day 30 in the Armenian calendar. Adding a month there lands on M13, day 5, which is 20 July 2026 in ISO: the five days of M13 clamp the day, while ISO and the Julian and Revised Julian calendars reach 15 August 2026.",
    start: "2026-07-15",
    op: "add",
    years: "",
    months: "1",
    weeks: "",
    days: "",
    overflow: "constrain",
    unit: "days",
    locale: "en",
  },
  {
    id: "armenian-m12-plus-month-reject",
    label:
      "Month code M12, day 30, year 1475 in the Armenian calendar, + 1 month, reject",
    description:
      "The same sum with reject: month code M13 has no day 30, so the Armenian calendar has no date, while ISO and the Julian and Revised Julian calendars answer 15 August 2026.",
    start: "2026-07-15",
    op: "add",
    years: "",
    months: "1",
    weeks: "",
    days: "",
    overflow: "reject",
    unit: "days",
    locale: "en",
  },
  {
    id: "bahai-into-extra-days",
    label:
      "Month code M18, day 19, year 172 in the Baháʼí calendar, + 1 month, constrain",
    description:
      "25 February 2016 is month code M18, day 19 in the Baháʼí calendar. The month after M18 is M19, the extra days, which has 4 days that year, so the day is clamped to day 4 and the Baháʼí result is 29 February 2016, while ISO reaches 25 March 2016.",
    start: "2016-02-25",
    op: "add",
    years: "",
    months: "1",
    weeks: "",
    days: "",
    overflow: "constrain",
    unit: "days",
    locale: "en",
  },
  {
    id: "bahai-into-extra-days-reject",
    label:
      "Month code M18, day 19, year 172 in the Baháʼí calendar, + 1 month, reject",
    description:
      "The same sum with reject: month code M19 has no day 19, so the Baháʼí calendar has no date.",
    start: "2016-02-25",
    op: "add",
    years: "",
    months: "1",
    weeks: "",
    days: "",
    overflow: "reject",
    unit: "days",
    locale: "en",
  },
  {
    id: "bahai-extra-day-plus-year",
    label:
      "Month code M19, day 5, year 174 in the Baháʼí calendar, + 1 year, constrain",
    description:
      "1 March 2018 is day 5 of M19, a month of 5 days. Year 175 has 4 extra days, so adding a year clamps the day to day 4, and the result is 1 March 2019, the same day ISO reaches.",
    start: "2018-03-01",
    op: "add",
    years: "1",
    months: "",
    weeks: "",
    days: "",
    overflow: "constrain",
    unit: "days",
    locale: "en",
  },
  {
    id: "vietnamese-leap-month-plus-year",
    label:
      "First day of leap month M02L, 1985 in the Vietnamese calendar, + 1 year, constrain",
    description:
      "21 March 1985 is the first day of month code M02L in the Vietnamese calendar. Adding a year there lands on M02, day 1 of 1986, which is 10 March 1986 in ISO, because 1986 has no M02L. ISO and the Julian, Revised Julian and Armenian calendars reach 21 March 1986.",
    start: "1985-03-21",
    op: "add",
    years: "1",
    months: "",
    weeks: "",
    days: "",
    overflow: "constrain",
    unit: "days",
    locale: "en",
  },
  {
    id: "vietnamese-leap-month-plus-year-reject",
    label:
      "First day of leap month M02L, 1985 in the Vietnamese calendar, + 1 year, reject",
    description:
      "The same sum with reject: 1986 has no M02L, so the Vietnamese calendar has no date, while ISO and the Julian, Revised Julian and Armenian calendars answer 21 March 1986.",
    start: "1985-03-21",
    op: "add",
    years: "1",
    months: "",
    weeks: "",
    days: "",
    overflow: "reject",
    unit: "days",
    locale: "en",
  },
  {
    id: "khmer-leap-day-plus-year",
    label:
      "Month code M07, day 30, year 2569 in the Khmer lunar calendar, + 1 year, constrain",
    description:
      "2025-06-25 is M07, day 30 in the Khmer lunar calendar. A year later M07 has no day 30, so the day is clamped and the result is 2026-06-14.",
    start: "2025-06-25",
    op: "add",
    years: "1",
    months: "",
    weeks: "",
    days: "",
    overflow: "constrain",
    unit: "days",
    locale: "en",
  },
  {
    id: "lao-leap-month-plus-year",
    label:
      "Month code M07L, day 15, year 2569 in the Lao lunar calendar, + 1 year, constrain",
    description:
      "2026-06-29 is M07L, day 15 in the Lao lunar calendar. The next year has no M07L, and the result is 2027-07-18.",
    start: "2026-06-29",
    op: "add",
    years: "1",
    months: "",
    weeks: "",
    days: "",
    overflow: "constrain",
    unit: "days",
    locale: "en",
  },
  {
    id: "thai-full-moon-plus-month",
    label:
      "Month code M08, day 15, year 2569 in the Thai lunar calendar, + 1 month, constrain",
    description:
      "2026-07-29 is M08, day 15 in the Thai lunar calendar. One month later is 2026-08-28.",
    start: "2026-07-29",
    op: "add",
    years: "",
    months: "1",
    weeks: "",
    days: "",
    overflow: "constrain",
    unit: "days",
    locale: "en",
  },
  {
    id: "khmer-leap-day-plus-year-reject",
    label:
      "Month code M07, day 30, year 2569 in the Khmer lunar calendar, + 1 year, reject",
    description:
      "The same sum with reject: M07 has no day 30 a year later, so the Khmer lunar calendar has no date.",
    start: "2025-06-25",
    op: "add",
    years: "1",
    months: "",
    weeks: "",
    days: "",
    overflow: "reject",
    unit: "days",
    locale: "en",
  },
  {
    id: "lao-leap-month-plus-year-reject",
    label:
      "Month code M07L, day 15, year 2569 in the Lao lunar calendar, + 1 year, reject",
    description:
      "The same sum with reject: the next year has no M07L, so the Lao lunar calendar has no date.",
    start: "2026-06-29",
    op: "add",
    years: "1",
    months: "",
    weeks: "",
    days: "",
    overflow: "reject",
    unit: "days",
    locale: "en",
  },
  {
    id: "thai-full-moon-plus-month-reject",
    label:
      "Month code M08, day 15, year 2569 in the Thai lunar calendar, + 1 month, reject",
    description:
      "The same sum with reject: M09 has a day 15, so the Thai lunar calendar still answers 2026-08-28.",
    start: "2026-07-29",
    op: "add",
    years: "",
    months: "1",
    weeks: "",
    days: "",
    overflow: "reject",
    unit: "days",
    locale: "en",
  },
  {
    id: "nanakshahi-leap-day-plus-year",
    label: "31 Phagun 555, plus one year",
    description:
      "13 March 2024 is 31 Phagun 555 in the Nanakshahi calendar, the 31st day of a leap year. A year later Phagun has 30 days, so the day is clamped to 30 Phagun 556, which is 13 March 2025 in ISO.",
    start: "2024-03-13",
    op: "add",
    years: "1",
    months: "",
    weeks: "",
    days: "",
    overflow: "constrain",
    unit: "days",
    locale: "en",
  },
];

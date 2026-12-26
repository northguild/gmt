import type { OracleRow, OracleSource } from "./oracle";

/** The fields a Nanakshahi read gives: `year` is the Nanakshahi year. */
export interface NanakshahiOracleFields {
  year: number;
  monthCode: string;
  day: number;
}

const ARCHIVE = "https://web.archive.org/web/";
const PUREWAL = "/http://www.purewal.biz/";

const published = (cite: string): OracleSource => ({
  cite,
  kind: "published",
  agrees: true,
});

const article = published(
  "Pal Singh Purewal, the calendar's designer, https://www.allaboutsikhs.com/the-sikh-nanakshahi-calendar-v15-853",
);
const paper = published(
  `Purewal, Gurbani and Nanakshahi Calendar, ${ARCHIVE}20161123081826${PUREWAL}Gurbani_and_Nanakshahi_Calendar.pdf`,
);
/** Prints a day and month for every year, with no year number; applied here to 535. */
const starts = published(
  `Purewal, month starts, fixed and the same every year, applied to 535, the first official year, ${ARCHIVE}20161123090331${PUREWAL}fixed_sangrand_dates.pdf`,
);
/** Prints a day and month for every year, with no year number; applied here to 535. */
const fixed = published(
  `Purewal, fixed dates of the year, applied to 535, the first official year, ${ARCHIVE}20161123082711${PUREWAL}gurpurbs_fixed_dates.pdf`,
);
const sgpc535 = published(
  `Shiromani Gurdwara Parbandhak Committee, introduction to its 535 calendar, ${ARCHIVE}20160826234305${PUREWAL}ns535calendar2003-04intropart1.pdf`,
);
const almanac545 = published(
  `Purewal, calendar for 545, ${ARCHIVE}20131126062237${PUREWAL}545NS_original_2013_14CE.pdf`,
);
const almanac2017 = published(
  `Purewal, almanac for 2017, ${ARCHIVE}20161123085914${PUREWAL}2017CE.pdf`,
);
const calendar555 = published(
  "American Sikh Council, Mool Nanakshahi calendar for 555, https://moolnanakshahicalendar.com/wp-content/uploads/2023/02/Mool-Nanakshahi-Calendare-2023-2024-Sammat-555.pdf",
);
const almanac3000 = published(
  `Purewal, almanac for AD 3000, ${ARCHIVE}20220314170218${PUREWAL}3000CENanakshahiandBikramiDates.pdf`,
);

/**
 * The independent check, run by `nanakshahi.test.ts` for every row: the month is the last printed
 * month start on or before the date, and the day is the distance from it.
 */
const CHECK: OracleSource = {
  cite: "count from the printed month starts, written for the test",
  kind: "formula",
  agrees: true,
};

function row(
  iso: string,
  year: number,
  monthCode: string,
  day: number,
  sources: OracleSource[],
): OracleRow<NanakshahiOracleFields> {
  return {
    iso,
    fields: { year, monthCode, day },
    sources,
    checkedAgainst: [CHECK],
    note: "",
  };
}

export const nanakshahiRows: readonly OracleRow<NanakshahiOracleFields>[] = [
  row("1999-03-14", 531, "M01", 1, [article]),
  row("2003-03-14", 535, "M01", 1, [starts]),
  row("2003-04-14", 535, "M02", 1, [sgpc535, starts]),
  row("2003-05-02", 535, "M02", 19, [fixed]),
  row("2003-05-15", 535, "M03", 1, [starts]),
  row("2003-06-11", 535, "M03", 28, [fixed]),
  row("2003-06-15", 535, "M04", 1, [starts]),
  row("2003-07-05", 535, "M04", 21, [fixed]),
  row("2003-07-16", 535, "M05", 1, [starts]),
  row("2003-07-23", 535, "M05", 8, [fixed]),
  row("2003-08-16", 535, "M06", 1, [starts]),
  row("2003-09-01", 535, "M06", 17, [fixed]),
  row("2003-09-15", 535, "M07", 1, [starts]),
  row("2003-10-09", 535, "M07", 25, [fixed]),
  row("2003-10-15", 535, "M08", 1, [starts]),
  row("2003-10-21", 535, "M08", 7, [fixed]),
  row("2003-11-14", 535, "M09", 1, [starts]),
  row("2003-11-24", 535, "M09", 11, [fixed]),
  row("2003-12-14", 535, "M10", 1, [starts]),
  row("2004-01-05", 535, "M10", 23, [fixed]),
  row("2004-01-13", 535, "M11", 1, [starts]),
  row("2004-01-31", 535, "M11", 19, [fixed]),
  row("2004-02-12", 535, "M12", 1, [starts]),
  row("2004-03-14", 536, "M01", 1, [paper]),
  row("2013-03-14", 545, "M01", 1, [almanac545]),
  row("2013-04-13", 545, "M01", 31, [almanac545]),
  row("2013-04-14", 545, "M02", 1, [almanac545]),
  row("2014-03-13", 545, "M12", 30, [almanac545]),
  row("2015-03-12", 546, "M12", 29, [article]),
  row("2016-03-11", 547, "M12", 29, [article]),
  row("2017-03-13", 548, "M12", 30, [almanac2017]),
  row("2017-03-14", 549, "M01", 1, [almanac2017]),
  row("2017-12-31", 549, "M10", 18, [almanac2017]),
  row("2023-03-14", 555, "M01", 1, [calendar555]),
  row("2024-02-12", 555, "M12", 1, [calendar555]),
  row("2024-02-29", 555, "M12", 18, [calendar555]),
  row("2024-03-01", 555, "M12", 19, [calendar555]),
  row("2024-03-13", 555, "M12", 31, [calendar555]),
  row("3000-01-01", 1531, "M10", 19, [almanac3000]),
  row("3000-02-28", 1531, "M12", 17, [almanac3000]),
  row("3000-03-01", 1531, "M12", 18, [almanac3000]),
  row("3000-03-13", 1531, "M12", 30, [almanac3000]),
  row("3000-03-14", 1532, "M01", 1, [almanac3000]),
  row("3000-05-14", 1532, "M02", 31, [almanac3000]),
  row("3000-12-31", 1532, "M10", 18, [almanac3000]),
];

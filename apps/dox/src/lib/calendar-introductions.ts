/**
 * What each calendar of the `calendrical` namespace is: the paragraph under its heading on the
 * namespace's reference index page. The text is for a reader who does not know the calendar; how
 * its functions and fields work is in the JSDoc and the calendar-systems guide.
 *
 * A module with no paragraph makes `calendarIntroduction` throw, so the build stops; nothing
 * stands in for it. `calendar-introductions.test.ts` checks the numbers against the library.
 */
import { CRESCENT_RANGE } from "../data/calendar-ranges";

/** Where West Bengal's Bengali calendar, which the Bangla rules do not give, can be read. */
export const WEST_BENGAL_POINTER =
  "When Each Solar Month Begins shows its month starts.";

/** The introduction of every calendar, keyed by module name, in the page's order. */
export const CALENDAR_INTRODUCTIONS: Readonly<Record<string, string>> = {
  armenian:
    "The Armenian calendar dates manuscripts, chronicles and inscriptions written in Armenian. Every year has 365 days: twelve months of 30 days, then five more days. The Gregorian calendar adds a leap day in some years and this calendar never does, so its new year moves one day earlier about every four years. Year 1 began in July 552.",
  bahai:
    "The Baháʼí calendar, also called the Badíʿ calendar, is the solar calendar that Baháʼí communities use for their holy days. A year has 19 months of 19 days, with four or five extra days before the last month. The Gregorian year begins on 1 January; this year begins on the day of the March equinox in Tehran, and each day runs from sunset to sunset. Year 1 began in 1844.",
  "balinese-pawukon":
    "The Pawukon is the 210-day cycle that sets many holy days and family ceremonies in Bali. It has no years and no months: ten weeks, of one to ten days, run side by side, and the 7-day weeks, called wuku, have 30 names. The weeks of three, five, six and seven days repeat evenly; the other six do not. A day begins at sunrise, and a holy day set by the cycle can fall twice in one Gregorian year.",
  bangla: `The Bangla calendar is the solar calendar that Bangladesh prints beside the Gregorian date on official papers. A year has twelve months of 29 to 31 days and begins in mid-April, and from then to 31 December its number is 593 less than the Gregorian year. Its rule for month lengths changed in 1994 and in 2019, so one day can have different Bangla dates under different rules. The Bengali calendar used in West Bengal is astronomical, and its dates can differ; ${WEST_BENGAL_POINTER}`,
  "bikram-sambat":
    "The Bikram Sambat calendar is the solar calendar that Nepal prints on official papers and sets its public holidays by. A year has twelve months of 29 to 32 days, where a Gregorian month has 28 to 31, and begins in mid-April. From then to 31 December its number is 57 more than the Gregorian year, and 56 more before that. Dates run from April 1943 to April 2123, and every date from 14 April 2027 is a prediction.",
  burmese:
    "The Burmese calendar is the lunisolar calendar of Myanmar, used for traditional festivals and religious days: its months follow the Moon, and extra months keep its years near the seasons. A month has 29 or 30 days, counted as waxing and then waning, where a Gregorian month has 28 to 31 days counted straight through. A year has 12 months, or 13 with the extra month, and some of the longer years also have one extra day. The printed year changes at the new year in mid-April, and from then to 31 December it is 638 less than the Gregorian year.",
  "hindu-lunisolar":
    "The Hindu lunisolar calendar sets the dates of many festivals and holy days in India: its months follow the Moon, and some years add a month to keep near the seasons. A month has a bright half while the Moon grows and a dark half while it shrinks, and a day takes its number from the lunar day at sunrise, so a number can be skipped or printed twice, where a Gregorian month counts straight through. You choose one of three reckonings, which differ in the era the year is counted from, where a month ends and where a year begins. Dates run from April 1983 to March 2123.",
  "hindu-solar":
    "The Hindu solar calendars count months by the Sun's passage through twelve parts of the sky, and are used in West Bengal, Kerala, Odisha and Tamil Nadu, among other places. A year has twelve months of 29 to 32 days, where a Gregorian month has 28 to 31. You choose one of four rules, Bengali, Malayalam, Odia or Tamil, which differ in the day a month starts, the month that opens the year and the number of the year. The year begins in mid-April, or in mid-August under the Malayalam rule, and dates run from 1983 to 2123.",
  "islamic-crescent": `The Islamic calendar here, also called Hijri, is the lunar calendar of Muslim months and festivals, computed from the first visibility of the crescent Moon. A month starts the day after the evening of the 29th if the Moon, after the new moon, then meets the altitude and elongation values you give, where you say to test them; otherwise the month has 30 days. Its months have 29 or 30 days and a year has 12 months and no leap month, so it is about 11 days shorter than the Gregorian year. There are no default values or places; dates run from ${CRESCENT_RANGE.firstYear} to ${CRESCENT_RANGE.lastYear} AH and are computed, so where a country decides by sighting the announced date can differ.`,
  julian:
    "The Julian calendar is a solar calendar with the same twelve months and month lengths as the Gregorian calendar. It dates historical records from before 1582, and several Orthodox churches use it for their fixed feasts. Every fourth year is a leap year, century years included, so 1900 was a leap year here and not in the Gregorian calendar. The gap between the two grows by a day at most century years; it is 13 days from March 1900 to March 2100.",
  nanakshahi:
    "This is the Nanakshahi calendar of 2003, also called Mool Nanakshahi, and every month starts on a fixed Gregorian date. Another calendar has been published under the same name since 2010. Some of its months start on other days, so some of its dates differ. No tool here computes it.",
  "nepal-sambat":
    "Nepal Sambat is a lunisolar calendar of Nepal kept by the Newar people: its months follow the Moon, and some years add a month, Anala. A month has a thva half while the Moon grows and a ga half while it shrinks, and a day takes its number from the lunar day, so a number can be skipped or printed twice, where a Gregorian month counts straight through. The year begins with the month Kachhala, in October or November, and dates here run from April 2025 to October 2028.",
  "revised-julian":
    "The Revised Julian calendar is a solar calendar adopted in 1923, and several Orthodox churches use it for their fixed feasts. Its months are the Gregorian months, and every date from 1 March 1600 to 28 February 2800 is the same in both calendars. The only difference is which century years are leap years: here, those that leave 200 or 600 when divided by 900.",
  "japanese-lunisolar":
    "The Japanese lunisolar calendar (kyūreki) was Japan's official calendar until the end of 1872. Some customs still follow it, and it gives each day its rokuyō, one of six day names. Its months begin on the day of the new moon at UTC+9 and have 29 or 30 days, and a year has 12 months, or 13 with a leap month, and begins in January or February. No public body decides the calendar now, and its rule does not settle which month is the leap month in the winter of 2033-34.",
  javanese:
    "The Javanese calendar is a lunar calendar used in Java, with twelve months in a year of 354 or 355 days, and each day begins at sunset. It is kept in two counts, a day apart: the Yogyakarta and Surakarta palaces use Asapon, and some communities keep the older Aboge, among them villages in Banyumas and the Kasepuhan palace in Cirebon. Asapon dates run from 24 March 1936 to 25 August 2052.",
  zoroastrian:
    "The Zoroastrian calendar is the solar calendar that Zoroastrian communities, among them the Parsis of India, use to set festivals such as Navroz and Khordad Sal. A year has twelve months of 30 days and then five Gatha days that end the year. You choose one of three variants: Shahenshahi and Kadmi have 365 days every year, with Shahenshahi 30 days behind Kadmi, while Fasli begins on 21 March and adds a sixth Gatha day in some years. Year 1 began in 632 in Shahenshahi and Kadmi, and in 631 in Fasli.",
  "khmer-lunar":
    "The Khmer lunar calendar is the lunisolar calendar used in Cambodia for Buddhist holy days, which the country announces. Its months follow the Moon and have 29 or 30 days, counted as waxing and then waning. Some years have a second month 8 and others have one extra day, so a year has 354, 355 or 384 days, and it begins in November or December, not on 1 January. The printed Buddhist year is 544 more than the Gregorian year from the day after the full moon of month 6 to 31 December, and 543 more before that day.",
  "lao-lunar":
    "The Lao lunar calendar is the lunisolar calendar used in Laos for Buddhist holy days, which the country announces. Its months follow the Moon and have 29 or 30 days, counted as waxing and then waning. Some years have a second month 8 and others have one extra day, so a year has 354, 355 or 384 days, and it begins in November or December, not on 1 January. The printed Buddhist year is 543 more than the Gregorian year from the new year in mid-April to 31 December, and 542 more before that day.",
  maya: "The Maya calendars are counts of days kept side by side, not one calendar of months and years that follows the seasons. The Long Count is the number of days since a fixed start, written in five places. The Tzolkʼin joins 13 numbers with 20 day names in a cycle of 260 days, and the Haabʼ has 18 months of 20 days and five more days, 365 in all, with no leap day. Inscriptions give a date in all three, and the 260-day count is still used for ceremonies in some Maya communities.",
  mongolian:
    "The Mongolian calendar here is the New Genden calendar, the lunisolar calendar that sets Tsagaan Sar, the lunar new year in Mongolia. Its months follow the Moon and have 29 or 30 days, and a year has 12 months, or 13 with a leap month that comes before the month whose number it shares. A day takes its number from the lunar day at dawn, so a month can skip a number or print one twice, where a Gregorian month counts straight through. From 1900 to 2100 the year begins in January, February or March, and it has the number of the Gregorian year it begins in.",
  "thai-lunar":
    "The Thai lunar calendar is the lunisolar calendar used in Thailand for Buddhist holy days, which the country announces. Its months follow the Moon and have 29 or 30 days, counted as waxing and then waning. Some years have a second month 8 and others have one extra day, so a year has 354, 355 or 384 days, and it begins in November or December, not on 1 January. The printed Buddhist year is 543 more than the Gregorian year and changes with it, on 1 January.",
  tibetan:
    "The Tibetan calendar here is the Phugpa calendar, the lunisolar calendar that sets the dates of Losar, the new year, and of Buddhist holy days for many Tibetan communities. Its months follow the Moon and have 29 or 30 days, and a year has 12 months, or 13 with a leap month that comes before the month whose number it shares. A day takes its number from the lunar day at dawn, so a month can skip a number or print one twice, where a Gregorian month counts straight through. From 1900 to 2100 the year begins in February or March; it is numbered here by the Gregorian year it begins in, and Tibetan calendars print a count 127 higher.",
  vietnamese:
    "The Vietnamese calendar (âm lịch) is a lunisolar calendar that sets the dates of Tết and other traditional festivals in Vietnam. Each month begins on the day of the new moon and has 29 or 30 days, where a Gregorian month has 28 to 31. A year has 12 months, or 13 with a leap month that repeats the number of the month before it; the year begins at Tết, in January or February, and has the number of the Gregorian year it begins in. Months start at UTC+7, which all of Vietnam has used since 1976; Southern Vietnam counted at UTC+8 until then.",
};

/**
 * The introduction of one calendar.
 *
 * @throws When the calendar has no paragraph in `CALENDAR_INTRODUCTIONS`.
 */
export function calendarIntroduction(module: string): string {
  const introduction = CALENDAR_INTRODUCTIONS[module];
  if (introduction === undefined) {
    throw new Error(
      `calendar "${module}" has no introduction: add one to CALENDAR_INTRODUCTIONS in src/lib/calendar-introductions.ts`,
    );
  }
  return introduction;
}

/**
 * What each Calendar Converter slot reserves (CORE-117): the widest text the library can put
 * in each plate and card, measured by asking it, and the printed calls at their widest.
 *
 * No DOM. The site types no string width; every sample comes from `buildModel` over the library.
 */
import type { CalendarLib } from "./calendar-lib";
import { CONVERTER_PRESETS } from "./calendar-converter-presets";
import { buildModel, eraText } from "./calendar-converter";
import { CALENDAR_SYSTEMS } from "./calendar-systems";
import type { NativeTemporal } from "./native-temporal";
import { WIDEST_DATE } from "./widest-date";

/** The widest text each slot can show: measured over the library's own answers. */
export interface Samples {
  written: string[];
  year: string[];
  monthCode: string[];
  day: string[];
  era: string[];
  long: string[];
  month: string[];
}

const EMPTY_SAMPLES: Samples = {
  written: [],
  year: [],
  monthCode: [],
  day: [],
  era: [],
  long: [],
  month: [],
};

/**
 * The samples before the library is loaded (the server's drawing): the widest date in the
 * longest annotation the list can make. `measureSamples` replaces them at mount.
 */
export function placeholderSamples(): Samples {
  const longest = [...CALENDAR_SYSTEMS].sort((a, b) => b.length - a.length)[0]!;
  return { ...EMPTY_SAMPLES, written: [`${WIDEST_DATE}[u-ca=${longest}]`] };
}

/**
 * What each plate and card can say, measured by asking the library: the widest date written in
 * every calendar, and its text in every preset locale. The site types no string width.
 */
export function measureSamples(lib: CalendarLib): Samples {
  const samples: Samples = {
    ...EMPTY_SAMPLES,
    written: [],
    year: [],
    monthCode: [],
    day: [],
    era: [],
    long: [],
    month: [],
  };
  const locales = [...new Set(CONVERTER_PRESETS.map((p) => p.locale))];
  for (const calendar of CALENDAR_SYSTEMS) {
    const model = buildModel(lib, null, {
      date: WIDEST_DATE,
      calendar,
      locale: locales[0]!,
    });
    if (model.written === null || model.fields === null) continue;
    samples.written.push(model.written);
    samples.year.push(model.fields.year);
    samples.monthCode.push(model.fields.monthCode);
    samples.day.push(model.fields.day);
    samples.era.push(eraText(model.fields));
    for (const locale of locales) {
      const read = buildModel(lib, null, {
        date: WIDEST_DATE,
        calendar,
        locale,
      });
      if (read.long !== null) samples.long.push(read.long);
      if (read.month !== null) samples.month.push(read.month);
    }
  }
  return samples;
}

/**
 * The printed calls at their widest: the lines the mount prints, built by the same function over
 * a library whose every call takes its longest path (a date with an era, a native date to read).
 * It is the calls frame's hidden twin, so the frame holds one height whatever the reader picks.
 */
export function callsSizerText(): string {
  const written = `${WIDEST_DATE}[u-ca=islamic-umalqura]`;
  const wide = {
    convertDateToCalendar: () => written,
    isValidCalendarDate: () => true,
    parseYearFromCalendarDate: () => "-271821",
    parseMonthCodeFromCalendarDate: () => "M12L",
    parseDayFromCalendarDate: () => "30",
    parseEraFromCalendarDate: () => "reiwa",
    parseEraYearFromCalendarDate: () => "1",
    formatDate: () => written,
    formatDateToParts: () => [{ type: "month", value: "M12L" }],
    buildCalendarDateFromYear: () => written,
    buildCalendarDateFromEra: () => written,
  } as unknown as CalendarLib;
  const fake = {
    PlainDate: {
      from: () => ({ withCalendar: () => ({ toString: () => written }) }),
    },
  } as unknown as NativeTemporal;
  return buildModel(wide, fake, {
    date: WIDEST_DATE,
    calendar: "islamic-umalqura",
    locale: CONVERTER_PRESETS[0]!.locale,
  }).calls.join("\n");
}

export const MustTestLocales = {
  enUS: "en-US",
  enGB: "en-GB",
  deDE: "de-DE",
  frFR: "fr-FR",
  esES: "es-ES",
  itIT: "it-IT",
  ptPT: "pt-PT",
  svSE: "sv-SE",
  isIS: "is-IS",
  zhCN: "zh-CN",
  zhTW: "zh-TW",
  jaJP: "ja-JP",
  koKR: "ko-KR",
  arSA: "ar-SA",
  heIL: "he-IL",
  ruRU: "ru-RU",
  trTR: "tr-TR",
  faIR: "fa-IR",
  thTH: "th-TH",
  arEG: "ar-EG",
  fiFI: "fi-FI",
  ptBR: "pt-BR",
  hyAM: "hy-AM",
  viVN: "vi-VN",
  myMM: "my-MM",
  loLA: "lo-LA",
  kmKH: "km-KH",
  boCN: "bo-CN",
  boIN: "bo-IN",
  bnBD: "bn-BD",
  msMY: "ms-MY",
  idID: "id-ID",
  hiIN: "hi-IN",
  neNP: "ne-NP",
  guIN: "gu-IN",
  paIN: "pa-IN",
  jvID: "jv-ID",
} as const;

/**
 * Locale to representative timeZone mapping for locale-aware APIs.
 *
 * Examples from this map:
 * - MustTestLocaleTimezones[MustTestLocales.enUS] => "America/New_York"
 *
 * Related matrix examples used by timeZone-centric tests:
 * - MustTestDstTimeZones["UTC"] => "UTC"
 * - MustTestDstTimeZones["Europe/Helsinki"] => "Europe/Helsinki"
 * - MustTestDstTimeZones["Pacific/Apia"] => "Pacific/Apia"
 * - MustTestDstTimeZones["Pacific/Niue"] => "Pacific/Niue"
 */
export const MustTestLocaleTimezones = {
  [MustTestLocales.enUS]: "America/New_York",
  [MustTestLocales.enGB]: "Europe/London",
  [MustTestLocales.deDE]: "Europe/Berlin",
  [MustTestLocales.frFR]: "Europe/Paris",
  [MustTestLocales.esES]: "Europe/Madrid",
  [MustTestLocales.itIT]: "Europe/Rome",
  [MustTestLocales.ptPT]: "Europe/Lisbon",
  [MustTestLocales.svSE]: "Europe/Stockholm",
  [MustTestLocales.isIS]: "Atlantic/Reykjavik",
  [MustTestLocales.zhCN]: "Asia/Shanghai",
  [MustTestLocales.zhTW]: "Asia/Taipei",
  [MustTestLocales.jaJP]: "Asia/Tokyo",
  [MustTestLocales.koKR]: "Asia/Seoul",
  [MustTestLocales.arSA]: "Asia/Riyadh",
  [MustTestLocales.heIL]: "Asia/Jerusalem",
  [MustTestLocales.ruRU]: "Europe/Moscow",
  [MustTestLocales.trTR]: "Europe/Istanbul",
  // Iran's only zone (tzdb asia); last DST in 2022; +03:30 is the first half-hour locale zone
  [MustTestLocales.faIR]: "Asia/Tehran",
  // Thailand's only zone (tzdb asia)
  [MustTestLocales.thTH]: "Asia/Bangkok",
  // Egypt's only zone (tzdb africa); DST is late April to late October, so February is standard time
  [MustTestLocales.arEG]: "Africa/Cairo",
  // Finland's only zone (tzdb europe); EU DST, February is standard time
  [MustTestLocales.fiFI]: "Europe/Helsinki",
  // CLDR 48 metaZones.xml: golden zone of the Brasilia metazone, Brazil's national time; last DST ended February 2019
  [MustTestLocales.ptBR]: "America/Sao_Paulo",
  // Armenia's only zone (tzdb asia); no DST since 2012, +04:00 all year
  [MustTestLocales.hyAM]: "Asia/Yerevan",
  // Vietnam's only zone (tzdb asia); UTC+7 all year
  [MustTestLocales.viVN]: "Asia/Ho_Chi_Minh",
  // Myanmar's only zone (tzdb asia); +06:30 all year
  [MustTestLocales.myMM]: "Asia/Yangon",
  // tzdb links Asia/Vientiane to Asia/Bangkok; +07:00 all year
  [MustTestLocales.loLA]: "Asia/Vientiane",
  // tzdb links Asia/Phnom_Penh to Asia/Bangkok; +07:00 all year
  [MustTestLocales.kmKH]: "Asia/Phnom_Penh",
  // one of China's two tzdb zones; Tibet keeps +08:00 all year
  [MustTestLocales.boCN]: "Asia/Shanghai",
  // India's only tzdb zone; +05:30 all year
  [MustTestLocales.boIN]: "Asia/Kolkata",
  // Bangladesh's only zone (tzdb asia); DST only in 2009; +06:00 since
  [MustTestLocales.bnBD]: "Asia/Dhaka",
  // tzdb links Asia/Kuala_Lumpur to Asia/Singapore; +08:00 all year
  [MustTestLocales.msMY]: "Asia/Kuala_Lumpur",
  // one of Indonesia's four tzdb zones (Java and Sumatra); +07:00 all year
  [MustTestLocales.idID]: "Asia/Jakarta",
  // India's only zone (tzdb asia); no DST since 1945, +05:30
  [MustTestLocales.hiIN]: "Asia/Kolkata",
  // Nepal's only zone (tzdb asia); +05:45, the matrix's quarter-hour offset
  [MustTestLocales.neNP]: "Asia/Kathmandu",
  // India's only zone (tzdb asia), as for hi-IN
  [MustTestLocales.guIN]: "Asia/Kolkata",
  // India's only zone, +05:30.
  [MustTestLocales.paIN]: "Asia/Kolkata",
  // Java's zone, +07:00 all year.
  [MustTestLocales.jvID]: "Asia/Jakarta",
} as const;

type LocaleKey = keyof typeof MustTestLocaleTimezones;

export const localeZonedDateTimeInputByLocale: Record<LocaleKey, string> = {
  [MustTestLocales.enUS]: "2024-02-03T14:30:45-05:00[America/New_York]",
  [MustTestLocales.enGB]: "2024-02-03T14:30:45+00:00[Europe/London]",
  [MustTestLocales.deDE]: "2024-02-03T14:30:45+01:00[Europe/Berlin]",
  [MustTestLocales.frFR]: "2024-02-03T14:30:45+01:00[Europe/Paris]",
  [MustTestLocales.esES]: "2024-02-03T14:30:45+01:00[Europe/Madrid]",
  [MustTestLocales.itIT]: "2024-02-03T14:30:45+01:00[Europe/Rome]",
  [MustTestLocales.ptPT]: "2024-02-03T14:30:45+00:00[Europe/Lisbon]",
  [MustTestLocales.svSE]: "2024-02-03T14:30:45+01:00[Europe/Stockholm]",
  [MustTestLocales.isIS]: "2024-02-03T14:30:45+00:00[Atlantic/Reykjavik]",
  [MustTestLocales.zhCN]: "2024-02-03T14:30:45+08:00[Asia/Shanghai]",
  [MustTestLocales.zhTW]: "2024-02-03T14:30:45+08:00[Asia/Taipei]",
  [MustTestLocales.jaJP]: "2024-02-03T14:30:45+09:00[Asia/Tokyo]",
  [MustTestLocales.koKR]: "2024-02-03T14:30:45+09:00[Asia/Seoul]",
  [MustTestLocales.arSA]: "2024-02-03T14:30:45+03:00[Asia/Riyadh]",
  [MustTestLocales.heIL]: "2024-02-03T14:30:45+02:00[Asia/Jerusalem]",
  [MustTestLocales.ruRU]: "2024-02-03T14:30:45+03:00[Europe/Moscow]",
  [MustTestLocales.trTR]: "2024-02-03T14:30:45+03:00[Europe/Istanbul]",
  [MustTestLocales.faIR]: "2024-02-03T14:30:45+03:30[Asia/Tehran]",
  [MustTestLocales.thTH]: "2024-02-03T14:30:45+07:00[Asia/Bangkok]",
  [MustTestLocales.arEG]: "2024-02-03T14:30:45+02:00[Africa/Cairo]",
  [MustTestLocales.fiFI]: "2024-02-03T14:30:45+02:00[Europe/Helsinki]",
  [MustTestLocales.ptBR]: "2024-02-03T14:30:45-03:00[America/Sao_Paulo]",
  [MustTestLocales.hyAM]: "2024-02-03T14:30:45+04:00[Asia/Yerevan]",
  [MustTestLocales.viVN]: "2024-02-03T14:30:45+07:00[Asia/Ho_Chi_Minh]",
  [MustTestLocales.myMM]: "2024-02-03T14:30:45+06:30[Asia/Yangon]",
  [MustTestLocales.loLA]: "2024-02-03T14:30:45+07:00[Asia/Vientiane]",
  [MustTestLocales.kmKH]: "2024-02-03T14:30:45+07:00[Asia/Phnom_Penh]",
  [MustTestLocales.boCN]: "2024-02-03T14:30:45+08:00[Asia/Shanghai]",
  [MustTestLocales.boIN]: "2024-02-03T14:30:45+05:30[Asia/Kolkata]",
  [MustTestLocales.bnBD]: "2024-02-03T14:30:45+06:00[Asia/Dhaka]",
  [MustTestLocales.msMY]: "2024-02-03T14:30:45+08:00[Asia/Kuala_Lumpur]",
  [MustTestLocales.idID]: "2024-02-03T14:30:45+07:00[Asia/Jakarta]",
  [MustTestLocales.hiIN]: "2024-02-03T14:30:45+05:30[Asia/Kolkata]",
  [MustTestLocales.neNP]: "2024-02-03T14:30:45+05:45[Asia/Kathmandu]",
  [MustTestLocales.guIN]: "2024-02-03T14:30:45+05:30[Asia/Kolkata]",
  [MustTestLocales.paIN]: "2024-02-03T14:30:45+05:30[Asia/Kolkata]",
  [MustTestLocales.jvID]: "2024-02-03T14:30:45+07:00[Asia/Jakarta]",
};

export const localeZonedRangeInputByLocale: Record<
  LocaleKey,
  { start: string; end: string }
> = {
  [MustTestLocales.enUS]: {
    start: "2024-02-03T14:30:45-05:00[America/New_York]",
    end: "2024-02-03T16:46:15-05:00[America/New_York]",
  },
  [MustTestLocales.enGB]: {
    start: "2024-02-03T14:30:45+00:00[Europe/London]",
    end: "2024-02-03T16:46:15+00:00[Europe/London]",
  },
  [MustTestLocales.deDE]: {
    start: "2024-02-03T14:30:45+01:00[Europe/Berlin]",
    end: "2024-02-03T16:46:15+01:00[Europe/Berlin]",
  },
  [MustTestLocales.frFR]: {
    start: "2024-02-03T14:30:45+01:00[Europe/Paris]",
    end: "2024-02-03T16:46:15+01:00[Europe/Paris]",
  },
  [MustTestLocales.esES]: {
    start: "2024-02-03T14:30:45+01:00[Europe/Madrid]",
    end: "2024-02-03T16:46:15+01:00[Europe/Madrid]",
  },
  [MustTestLocales.itIT]: {
    start: "2024-02-03T14:30:45+01:00[Europe/Rome]",
    end: "2024-02-03T16:46:15+01:00[Europe/Rome]",
  },
  [MustTestLocales.ptPT]: {
    start: "2024-02-03T14:30:45+00:00[Europe/Lisbon]",
    end: "2024-02-03T16:46:15+00:00[Europe/Lisbon]",
  },
  [MustTestLocales.svSE]: {
    start: "2024-02-03T14:30:45+01:00[Europe/Stockholm]",
    end: "2024-02-03T16:46:15+01:00[Europe/Stockholm]",
  },
  [MustTestLocales.isIS]: {
    start: "2024-02-03T14:30:45+00:00[Atlantic/Reykjavik]",
    end: "2024-02-03T16:46:15+00:00[Atlantic/Reykjavik]",
  },
  [MustTestLocales.zhCN]: {
    start: "2024-02-03T14:30:45+08:00[Asia/Shanghai]",
    end: "2024-02-03T16:46:15+08:00[Asia/Shanghai]",
  },
  [MustTestLocales.zhTW]: {
    start: "2024-02-03T14:30:45+08:00[Asia/Taipei]",
    end: "2024-02-03T16:46:15+08:00[Asia/Taipei]",
  },
  [MustTestLocales.jaJP]: {
    start: "2024-02-03T14:30:45+09:00[Asia/Tokyo]",
    end: "2024-02-03T16:46:15+09:00[Asia/Tokyo]",
  },
  [MustTestLocales.koKR]: {
    start: "2024-02-03T14:30:45+09:00[Asia/Seoul]",
    end: "2024-02-03T16:46:15+09:00[Asia/Seoul]",
  },
  [MustTestLocales.arSA]: {
    start: "2024-02-03T14:30:45+03:00[Asia/Riyadh]",
    end: "2024-02-03T16:46:15+03:00[Asia/Riyadh]",
  },
  [MustTestLocales.heIL]: {
    start: "2024-02-03T14:30:45+02:00[Asia/Jerusalem]",
    end: "2024-02-03T16:46:15+02:00[Asia/Jerusalem]",
  },
  [MustTestLocales.ruRU]: {
    start: "2024-02-03T14:30:45+03:00[Europe/Moscow]",
    end: "2024-02-03T16:46:15+03:00[Europe/Moscow]",
  },
  [MustTestLocales.trTR]: {
    start: "2024-02-03T14:30:45+03:00[Europe/Istanbul]",
    end: "2024-02-03T16:46:15+03:00[Europe/Istanbul]",
  },
  [MustTestLocales.faIR]: {
    start: "2024-02-03T14:30:45+03:30[Asia/Tehran]",
    end: "2024-02-03T16:46:15+03:30[Asia/Tehran]",
  },
  [MustTestLocales.thTH]: {
    start: "2024-02-03T14:30:45+07:00[Asia/Bangkok]",
    end: "2024-02-03T16:46:15+07:00[Asia/Bangkok]",
  },
  [MustTestLocales.arEG]: {
    start: "2024-02-03T14:30:45+02:00[Africa/Cairo]",
    end: "2024-02-03T16:46:15+02:00[Africa/Cairo]",
  },
  [MustTestLocales.fiFI]: {
    start: "2024-02-03T14:30:45+02:00[Europe/Helsinki]",
    end: "2024-02-03T16:46:15+02:00[Europe/Helsinki]",
  },
  [MustTestLocales.ptBR]: {
    start: "2024-02-03T14:30:45-03:00[America/Sao_Paulo]",
    end: "2024-02-03T16:46:15-03:00[America/Sao_Paulo]",
  },
  [MustTestLocales.hyAM]: {
    start: "2024-02-03T14:30:45+04:00[Asia/Yerevan]",
    end: "2024-02-03T16:46:15+04:00[Asia/Yerevan]",
  },
  [MustTestLocales.viVN]: {
    start: "2024-02-03T14:30:45+07:00[Asia/Ho_Chi_Minh]",
    end: "2024-02-03T16:46:15+07:00[Asia/Ho_Chi_Minh]",
  },
  [MustTestLocales.myMM]: {
    start: "2024-02-03T14:30:45+06:30[Asia/Yangon]",
    end: "2024-02-03T16:46:15+06:30[Asia/Yangon]",
  },
  [MustTestLocales.loLA]: {
    start: "2024-02-03T14:30:45+07:00[Asia/Vientiane]",
    end: "2024-02-03T16:46:15+07:00[Asia/Vientiane]",
  },
  [MustTestLocales.kmKH]: {
    start: "2024-02-03T14:30:45+07:00[Asia/Phnom_Penh]",
    end: "2024-02-03T16:46:15+07:00[Asia/Phnom_Penh]",
  },
  [MustTestLocales.boCN]: {
    start: "2024-02-03T14:30:45+08:00[Asia/Shanghai]",
    end: "2024-02-03T16:46:15+08:00[Asia/Shanghai]",
  },
  [MustTestLocales.boIN]: {
    start: "2024-02-03T14:30:45+05:30[Asia/Kolkata]",
    end: "2024-02-03T16:46:15+05:30[Asia/Kolkata]",
  },
  [MustTestLocales.bnBD]: {
    start: "2024-02-03T14:30:45+06:00[Asia/Dhaka]",
    end: "2024-02-03T16:46:15+06:00[Asia/Dhaka]",
  },
  [MustTestLocales.msMY]: {
    start: "2024-02-03T14:30:45+08:00[Asia/Kuala_Lumpur]",
    end: "2024-02-03T16:46:15+08:00[Asia/Kuala_Lumpur]",
  },
  [MustTestLocales.idID]: {
    start: "2024-02-03T14:30:45+07:00[Asia/Jakarta]",
    end: "2024-02-03T16:46:15+07:00[Asia/Jakarta]",
  },
  [MustTestLocales.hiIN]: {
    start: "2024-02-03T14:30:45+05:30[Asia/Kolkata]",
    end: "2024-02-03T16:46:15+05:30[Asia/Kolkata]",
  },
  [MustTestLocales.neNP]: {
    start: "2024-02-03T14:30:45+05:45[Asia/Kathmandu]",
    end: "2024-02-03T16:46:15+05:45[Asia/Kathmandu]",
  },
  [MustTestLocales.guIN]: {
    start: "2024-02-03T14:30:45+05:30[Asia/Kolkata]",
    end: "2024-02-03T16:46:15+05:30[Asia/Kolkata]",
  },
  [MustTestLocales.paIN]: {
    start: "2024-02-03T14:30:45+05:30[Asia/Kolkata]",
    end: "2024-02-03T16:46:15+05:30[Asia/Kolkata]",
  },
  [MustTestLocales.jvID]: {
    start: "2024-02-03T14:30:45+07:00[Asia/Jakarta]",
    end: "2024-02-03T16:46:15+07:00[Asia/Jakarta]",
  },
};

// Plain-date counterpart for formatDateRange (J14). A PlainDate has no
// timezone, so unlike localeZonedRangeInputByLocale this is not derived
// per-locale — every locale formats the same two-calendar-day span.
const PLAIN_DATE_RANGE = { start: "2024-02-03", end: "2024-02-05" };
export const localeDateRangeInputByLocale: Record<
  LocaleKey,
  { start: string; end: string }
> = Object.fromEntries(
  Object.values(MustTestLocales).map((locale) => [locale, PLAIN_DATE_RANGE]),
) as Record<LocaleKey, { start: string; end: string }>;

// Plain-datetime counterpart of the zoned range fixtures above, for
// formatDateTimeRange (J14). Same calendar date/time values, no offset or
// IANA zone attached.
export const localeDateTimeRangeInputByLocale: Record<
  LocaleKey,
  { start: string; end: string }
> = Object.fromEntries(
  Object.entries(localeZonedRangeInputByLocale).map(([locale, range]) => [
    locale,
    { start: range.start.slice(0, 19), end: range.end.slice(0, 19) },
  ]),
) as Record<LocaleKey, { start: string; end: string }>;

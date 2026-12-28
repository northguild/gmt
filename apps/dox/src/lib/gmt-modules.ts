/**
 * Static registry of gmt module imports for the browser.
 *
 * Each entry is a dynamic import of a module barrel
 * (`@northguild/gmt/<ns>/<module>`). Vite resolves these at build time,
 * so the polyfill + the requested module are bundled into a separate chunk
 * that only loads when a playground hydrates (`client:visible`).
 *
 * Import at module granularity only — never namespace (`@northguild/gmt/zoned`)
 * and never per-function. See DOX-B1a spec, "Corrected 2026-08-26".
 */

export const GMT_MODULES: Record<
  string,
  () => Promise<Record<string, unknown>>
> = {
  // --- plain ---
  "plain/calculate": () => import("@northguild/gmt/plain/calculate"),
  "plain/chop": () => import("@northguild/gmt/plain/chop"),
  "plain/compare": () => import("@northguild/gmt/plain/compare"),
  "plain/convert": () => import("@northguild/gmt/plain/convert"),
  "plain/format": () => import("@northguild/gmt/plain/format"),
  "plain/get": () => import("@northguild/gmt/plain/get"),
  "plain/interval": () => import("@northguild/gmt/plain/interval"),
  "plain/locale": () => import("@northguild/gmt/plain/locale"),
  "plain/map": () => import("@northguild/gmt/plain/map"),
  "plain/parse": () => import("@northguild/gmt/plain/parse"),
  "plain/validate": () => import("@northguild/gmt/plain/validate"),

  // --- precision ---
  "precision/calculate": () => import("@northguild/gmt/precision/calculate"),
  "precision/convert": () => import("@northguild/gmt/precision/convert"),
  "precision/format": () => import("@northguild/gmt/precision/format"),
  "precision/identifiers": () =>
    import("@northguild/gmt/precision/identifiers"),
  "precision/parse": () => import("@northguild/gmt/precision/parse"),
  "precision/validate": () => import("@northguild/gmt/precision/validate"),

  // --- timescale ---
  "timescale/calculate": () => import("@northguild/gmt/timescale/calculate"),
  "timescale/convert": () => import("@northguild/gmt/timescale/convert"),
  "timescale/format": () => import("@northguild/gmt/timescale/format"),
  "timescale/parse": () => import("@northguild/gmt/timescale/parse"),
  "timescale/validate": () => import("@northguild/gmt/timescale/validate"),

  // --- finance ---
  "finance/format": () => import("@northguild/gmt/finance/format"),
  "finance/parse": () => import("@northguild/gmt/finance/parse"),
  "finance/validate": () => import("@northguild/gmt/finance/validate"),

  // --- gnss ---
  "gnss/convert": () => import("@northguild/gmt/gnss/convert"),

  // --- instant ---
  "instant/convert": () => import("@northguild/gmt/instant/convert"),
  "instant/parse": () => import("@northguild/gmt/instant/parse"),
  "instant/validate": () => import("@northguild/gmt/instant/validate"),

  // --- aviation ---
  "aviation/format": () => import("@northguild/gmt/aviation/format"),
  "aviation/parse": () => import("@northguild/gmt/aviation/parse"),
  "aviation/validate": () => import("@northguild/gmt/aviation/validate"),

  // --- calendar ---
  "calendar/business": () => import("@northguild/gmt/calendar/business"),
  "calendar/calculate": () => import("@northguild/gmt/calendar/calculate"),
  "calendar/hours": () => import("@northguild/gmt/calendar/hours"),
  "calendar/rules": () => import("@northguild/gmt/calendar/rules"),
  "calendar/validate": () => import("@northguild/gmt/calendar/validate"),

  // --- interval ---
  "interval/calculate": () => import("@northguild/gmt/interval/calculate"),
  "interval/compare": () => import("@northguild/gmt/interval/compare"),
  "interval/validate": () => import("@northguild/gmt/interval/validate"),

  // --- transport ---
  "transport/calculate": () => import("@northguild/gmt/transport/calculate"),
  "transport/compare": () => import("@northguild/gmt/transport/compare"),
  "transport/convert": () => import("@northguild/gmt/transport/convert"),

  // --- workforce ---
  "workforce/calculate": () => import("@northguild/gmt/workforce/calculate"),
  "workforce/validate": () => import("@northguild/gmt/workforce/validate"),

  // --- intermodal ---
  "intermodal/calculate": () => import("@northguild/gmt/intermodal/calculate"),
  "intermodal/format": () => import("@northguild/gmt/intermodal/format"),
  "intermodal/parse": () => import("@northguild/gmt/intermodal/parse"),
  "intermodal/validate": () => import("@northguild/gmt/intermodal/validate"),

  // --- healthcare ---
  "healthcare/format": () => import("@northguild/gmt/healthcare/format"),
  "healthcare/parse": () => import("@northguild/gmt/healthcare/parse"),
  "healthcare/validate": () => import("@northguild/gmt/healthcare/validate"),

  // --- duration ---
  "duration/calculate": () => import("@northguild/gmt/duration/calculate"),
  "duration/compare": () => import("@northguild/gmt/duration/compare"),
  "duration/format": () => import("@northguild/gmt/duration/format"),
  "duration/normalize": () => import("@northguild/gmt/duration/normalize"),
  "duration/parse": () => import("@northguild/gmt/duration/parse"),
  "duration/validate": () => import("@northguild/gmt/duration/validate"),

  // --- zoned ---
  "zoned/calculate": () => import("@northguild/gmt/zoned/calculate"),
  "zoned/chop": () => import("@northguild/gmt/zoned/chop"),
  "zoned/classify": () => import("@northguild/gmt/zoned/classify"),
  "zoned/compare": () => import("@northguild/gmt/zoned/compare"),
  "zoned/convert": () => import("@northguild/gmt/zoned/convert"),
  "zoned/format": () => import("@northguild/gmt/zoned/format"),
  "zoned/get": () => import("@northguild/gmt/zoned/get"),
  "zoned/interval": () => import("@northguild/gmt/zoned/interval"),
  "zoned/map": () => import("@northguild/gmt/zoned/map"),
  "zoned/parse": () => import("@northguild/gmt/zoned/parse"),
  "zoned/validate": () => import("@northguild/gmt/zoned/validate"),

  // --- unix ---
  "unix/calculate": () => import("@northguild/gmt/unix/calculate"),
  "unix/compare": () => import("@northguild/gmt/unix/compare"),
  "unix/convert": () => import("@northguild/gmt/unix/convert"),
  "unix/format": () => import("@northguild/gmt/unix/format"),
  "unix/get": () => import("@northguild/gmt/unix/get"),
  "unix/interval": () => import("@northguild/gmt/unix/interval"),
  "unix/parse": () => import("@northguild/gmt/unix/parse"),
  "unix/validate": () => import("@northguild/gmt/unix/validate"),

  // --- utc ---
  "utc/calculate": () => import("@northguild/gmt/utc/calculate"),
  "utc/chop": () => import("@northguild/gmt/utc/chop"),
  "utc/compare": () => import("@northguild/gmt/utc/compare"),
  "utc/convert": () => import("@northguild/gmt/utc/convert"),
  "utc/format": () => import("@northguild/gmt/utc/format"),
  "utc/get": () => import("@northguild/gmt/utc/get"),
  "utc/interval": () => import("@northguild/gmt/utc/interval"),
  "utc/parse": () => import("@northguild/gmt/utc/parse"),
  "utc/validate": () => import("@northguild/gmt/utc/validate"),

  // --- span ---
  "span/calculate": () => import("@northguild/gmt/span/calculate"),
  "span/validate": () => import("@northguild/gmt/span/validate"),

  // --- rail ---
  "rail/convert": () => import("@northguild/gmt/rail/convert"),
  "rail/format": () => import("@northguild/gmt/rail/format"),
  "rail/parse": () => import("@northguild/gmt/rail/parse"),
  "rail/validate": () => import("@northguild/gmt/rail/validate"),

  // --- iot ---
  "iot/convert": () => import("@northguild/gmt/iot/convert"),
  "iot/validate": () => import("@northguild/gmt/iot/validate"),

  // --- recurrence ---
  "recurrence/calculate": () => import("@northguild/gmt/recurrence/calculate"),
  "recurrence/parse": () => import("@northguild/gmt/recurrence/parse"),

  // --- calendrical ---
  "calendrical/armenian": () => import("@northguild/gmt/calendrical/armenian"),
  "calendrical/bahai": () => import("@northguild/gmt/calendrical/bahai"),
  "calendrical/bangla": () => import("@northguild/gmt/calendrical/bangla"),
  "calendrical/bikram-sambat": () =>
    import("@northguild/gmt/calendrical/bikram-sambat"),
  "calendrical/hindu-lunisolar": () =>
    import("@northguild/gmt/calendrical/hindu-lunisolar"),
  "calendrical/hindu-solar": () =>
    import("@northguild/gmt/calendrical/hindu-solar"),
  "calendrical/nepal-sambat": () =>
    import("@northguild/gmt/calendrical/nepal-sambat"),
  "calendrical/nanakshahi": () =>
    import("@northguild/gmt/calendrical/nanakshahi"),
  "calendrical/burmese": () => import("@northguild/gmt/calendrical/burmese"),
  "calendrical/tibetan": () => import("@northguild/gmt/calendrical/tibetan"),
  "calendrical/mongolian": () =>
    import("@northguild/gmt/calendrical/mongolian"),
  "calendrical/vietnamese": () =>
    import("@northguild/gmt/calendrical/vietnamese"),
  "calendrical/khmer-lunar": () =>
    import("@northguild/gmt/calendrical/khmer-lunar"),
  "calendrical/lao-lunar": () =>
    import("@northguild/gmt/calendrical/lao-lunar"),
  "calendrical/thai-lunar": () =>
    import("@northguild/gmt/calendrical/thai-lunar"),
  "calendrical/maya": () => import("@northguild/gmt/calendrical/maya"),
  "calendrical/balinese-pawukon": () =>
    import("@northguild/gmt/calendrical/balinese-pawukon"),
  "calendrical/japanese-lunisolar": () =>
    import("@northguild/gmt/calendrical/japanese-lunisolar"),
  "calendrical/julian": () => import("@northguild/gmt/calendrical/julian"),
  "calendrical/javanese": () => import("@northguild/gmt/calendrical/javanese"),
  "calendrical/revised-julian": () =>
    import("@northguild/gmt/calendrical/revised-julian"),
  "calendrical/islamic-crescent": () =>
    import("@northguild/gmt/calendrical/islamic-crescent"),
  "calendrical/zoroastrian": () =>
    import("@northguild/gmt/calendrical/zoroastrian"),

  // --- regex ---
  regex: () => import("@northguild/gmt/regex"),
};

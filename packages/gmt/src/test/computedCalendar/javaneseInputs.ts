/** Date arguments every Javanese function refuses. */
export const INVALID_JAVANESE_DATES: [string, unknown][] = [
  ['""', ""],
  ['"abc"', "abc"],
  ['"2026-02-30"', "2026-02-30"],
  ['"2026-6-17"', "2026-6-17"],
  ['"20260617"', "20260617"],
  ['"2026-06-17T00:00:00"', "2026-06-17T00:00:00"],
  ['"2026-06-17[u-ca=gregory]"', "2026-06-17[u-ca=gregory]"],
  ['"2026-06-17[Asia/Jakarta]"', "2026-06-17[Asia/Jakarta]"],
  ["undefined", undefined],
  ["null", null],
  ["20260617", 20260617],
  ["{}", {}],
  // oxlint-disable-next-line @northguild/gmt-oxlint/no-new-date -- unsupported-type fixture
  ["new Date(0)", new Date(0)], // date-ban: a Date as the unsupported-type fixture
];

/** Kurup arguments every Javanese calendar function refuses. */
export const INVALID_JAVANESE_KURUPS: [string, unknown][] = [
  ["undefined", undefined],
  ["null", null],
  ['""', ""],
  ['"ASAPON"', "ASAPON"],
  ['"anenhing"', "anenhing"],
  ['"toString"', "toString"],
  ['"__proto__"', "__proto__"],
];

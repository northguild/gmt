import type { OracleRow, OracleSource } from "./oracle";

/** The fields an Armenian read gives: `year` is arithmetic (year 0 and below run back from the epoch). */
export interface ArmenianOracleFields {
  year: number;
  monthCode: string;
  day: number;
}

const CC_APPENDIX_C =
  "Reingold & Dershowitz, Calendrical Calculations, Appendix C sample dates, the authors' dates1.tsv (Armenian column)";
const CC_EPOCH =
  "Reingold & Dershowitz 4th ed., section 1.11, armenian-epoch = R.D. 201443 (July 11, 552 CE Julian)";
const DULAURIER =
  "Dulaurier 1859, Recherches sur la chronologie armenienne, p. 104: era begins Thursday 11 July 552, 'style vulgaire' (Julian)";
const CHECK = "independent 365-day count from the epoch, written for the test";

const published = (cite: string): OracleSource => ({
  cite,
  kind: "published",
  agrees: true,
});
const formula = (cite: string): OracleSource => ({
  cite,
  kind: "formula",
  agrees: true,
});

/** An Appendix C date, carried by its R.D. number. */
const CC_APPENDIX_C_RD = (rd: number): string => `${CC_APPENDIX_C}, R.D. ${rd}`;

/**
 * The independent check, run for every row on 2026-12-19 by a script written for the story: it
 * counts 365-day years and 30-day months from R.D. 201443 (no code or table copied), converts the
 * row's ISO date to an R.D. number, and compares both to the row. All rows match. The Appendix C
 * rows were compared the same day with `dates1.tsv`, the sample-date file the book's authors
 * published ("Sample dates from Appendix C"; read in the GitHub mirror `jplozf/calendrica`): R.D.
 * number, Gregorian date and Armenian date agree in all 33. The printed page was not read.
 */
const check = (): OracleSource => formula(CHECK);

function row(
  iso: string,
  year: number,
  monthCode: string,
  day: number,
  sources: OracleSource[],
): OracleRow<ArmenianOracleFields> {
  return {
    iso,
    fields: { year, monthCode, day },
    sources,
    checkedAgainst: [check()],
    note: "",
  };
}

const EDGE = formula(CHECK);

/**
 * The Armenian calendar rows. Epoch day = R.D. - 719163. The first block is the epoch and the
 * edges of years, then the Appendix C sample dates.
 */
export const armenianRows: readonly OracleRow<ArmenianOracleFields>[] = [
  // Armenian 1 M01 1 = Julian 552-07-11 = R.D. 201443.
  row("0552-07-13", 1, "M01", 1, [published(CC_EPOCH), published(DULAURIER)]),
  // The last day before the epoch: year 0 closes with its five days.
  row("0552-07-12", 0, "M13", 5, [EDGE]),
  row("0551-07-14", 0, "M01", 1, [EDGE]),
  row("0550-07-14", -1, "M01", 1, [EDGE]),
  // Last 30-day month, last epagomenal day, new year, first epagomenal day.
  row("2026-07-15", 1475, "M12", 30, [EDGE]),
  row("2026-07-20", 1475, "M13", 5, [EDGE]),
  row("2026-07-21", 1476, "M01", 1, [EDGE]),
  row("2027-07-16", 1476, "M13", 1, [EDGE]),
  // An ISO leap day has no Armenian effect.
  row("2024-02-29", 1473, "M08", 13, [EDGE]),
  // Temporal's first and last dates.
  row("-271821-04-19", -272554, "M10", 25, [EDGE]),
  row("+275760-09-13", 275392, "M01", 6, [EDGE]),
  row("-000586-07-24", -1138, "M04", 10, [
    published(CC_APPENDIX_C_RD(-214193)),
  ]),
  row("-000168-12-05", -720, "M12", 6, [published(CC_APPENDIX_C_RD(-61387))]),
  row("0070-09-24", -482, "M11", 22, [published(CC_APPENDIX_C_RD(25469))]),
  row("0135-10-02", -417, "M12", 15, [published(CC_APPENDIX_C_RD(49217))]),
  row("0470-01-08", -82, "M06", 10, [published(CC_APPENDIX_C_RD(171307))]),
  row("0576-05-20", 24, "M11", 18, [published(CC_APPENDIX_C_RD(210155))]),
  row("0694-11-10", 143, "M06", 5, [published(CC_APPENDIX_C_RD(253427))]),
  row("1013-04-25", 462, "M02", 3, [published(CC_APPENDIX_C_RD(369740))]),
  row("1096-05-24", 545, "M03", 23, [published(CC_APPENDIX_C_RD(400085))]),
  row("1190-03-23", 639, "M02", 13, [published(CC_APPENDIX_C_RD(434355))]),
  row("1240-03-10", 689, "M02", 13, [published(CC_APPENDIX_C_RD(452605))]),
  row("1288-04-02", 737, "M03", 18, [published(CC_APPENDIX_C_RD(470160))]),
  row("1298-04-27", 747, "M04", 15, [published(CC_APPENDIX_C_RD(473837))]),
  row("1391-06-12", 840, "M06", 23, [published(CC_APPENDIX_C_RD(507850))]),
  row("1436-02-03", 885, "M02", 24, [published(CC_APPENDIX_C_RD(524156))]),
  row("1492-04-09", 941, "M05", 14, [published(CC_APPENDIX_C_RD(544676))]),
  row("1553-09-19", 1002, "M11", 11, [published(CC_APPENDIX_C_RD(567118))]),
  row("1560-03-05", 1009, "M04", 25, [published(CC_APPENDIX_C_RD(569477))]),
  row("1648-06-10", 1097, "M08", 24, [published(CC_APPENDIX_C_RD(601716))]),
  row("1680-06-30", 1129, "M09", 22, [published(CC_APPENDIX_C_RD(613424))]),
  row("1716-07-24", 1165, "M10", 24, [published(CC_APPENDIX_C_RD(626596))]),
  row("1768-06-19", 1217, "M10", 2, [published(CC_APPENDIX_C_RD(645554))]),
  row("1819-08-02", 1268, "M11", 27, [published(CC_APPENDIX_C_RD(664224))]),
  row("1839-03-27", 1288, "M07", 24, [published(CC_APPENDIX_C_RD(671401))]),
  row("1903-04-19", 1352, "M09", 2, [published(CC_APPENDIX_C_RD(694799))]),
  row("1929-08-25", 1379, "M01", 12, [published(CC_APPENDIX_C_RD(704424))]),
  row("1941-09-29", 1391, "M02", 20, [published(CC_APPENDIX_C_RD(708842))]),
  row("1943-04-19", 1392, "M09", 12, [published(CC_APPENDIX_C_RD(709409))]),
  row("1943-10-07", 1393, "M02", 28, [published(CC_APPENDIX_C_RD(709580))]),
  row("1992-03-17", 1441, "M08", 22, [published(CC_APPENDIX_C_RD(727274))]),
  row("1996-02-25", 1445, "M08", 2, [published(CC_APPENDIX_C_RD(728714))]),
  row("2038-11-10", 1488, "M04", 26, [published(CC_APPENDIX_C_RD(744313))]),
  row("2094-07-18", 1544, "M01", 15, [published(CC_APPENDIX_C_RD(764652))]),
];

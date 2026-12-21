import type { OracleRow, OracleSource } from "./oracle";

/** The fields a Vietnamese read gives to the harness: `year` is the related ISO year. */
export interface VietnameseOracleFields {
  year: number;
  monthCode: string;
  day: number;
}

const BOARD =
  "The national calendar board's article on the lunar calendar, Nhân Dân (newspaper): the years whose Tết differs from China's";
const VNE =
  "VnExpress, 21 July 2006, on the months that differ between the Vietnamese and Chinese calendars";
const HND =
  'Hồ Ngọc Đức, "Computing the Vietnamese lunar calendar" (rules page with worked dates)';
const DE440 =
  "JPL DE440 new moons and solar terms at UTC+7, computed for the story";
const BOOK = "Calendrical Calculations, 3rd-edition code, run at UTC+7";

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

const COMPUTED = formula(DE440);
const CHECK = formula(BOOK);

function row(
  iso: string,
  year: number,
  monthCode: string,
  day: number,
  sources: OracleSource[],
  checkedAgainst: OracleSource[] = [],
): OracleRow<VietnameseOracleFields> {
  return {
    iso,
    fields: { year, monthCode, day },
    sources,
    checkedAgainst,
    note: "",
  };
}

/**
 * The Vietnamese rows. `published` only where a source prints the date pair; the rest are computed
 * from DE440 new moons and solar terms at UTC+7 (UTC+8 before 1968-01-01). The book's 3rd-edition
 * code, run at UTC+7, agrees with every row except 2103-02-07, which is after the last month it
 * was run for.
 *
 * Leap month `M07L` of 1987: the algorithm of Calendrical Calculations and Hồ Ngọc Đức's table
 * both give it, and no official published source was found. The row stays a computed one.
 */
export const vietnameseRows: readonly OracleRow<VietnameseOracleFields>[] = [
  // First Tết under UTC+7; China's is 1968-01-30.
  row("1968-01-29", 1968, "M01", 1, [published(BOARD)], [CHECK]),
  // China's is 1969-02-17.
  row("1969-02-16", 1969, "M01", 1, [published(BOARD)], [CHECK]),
  // China has M11 here, after its leap M10L.
  row("1984-12-22", 1984, "M12", 1, [COMPUTED], [CHECK]),
  // A month before China's 1985-02-20.
  row(
    "1985-01-21",
    1985,
    "M01",
    1,
    [published(HND), published(BOARD)],
    [CHECK],
  ),
  // A leap month China does not have, and its last day.
  row("1985-03-21", 1985, "M02L", 1, [published(HND)], [CHECK]),
  row("1985-04-19", 1985, "M02L", 30, [COMPUTED], [CHECK]),
  // The calendars agree again.
  row("1985-04-20", 1985, "M03", 1, [COMPUTED], [CHECK]),
  // China's M06L 1.
  row("1987-07-26", 1987, "M07", 1, [COMPUTED], [CHECK]),
  // The leap month differs from China's; see the note above on the source.
  row("1987-08-24", 1987, "M07L", 1, [COMPUTED], [CHECK]),
  // China's 2006-06-26.
  row("2006-06-25", 2006, "M06", 1, [published(VNE)], [CHECK]),
  // New moon 23:15 at UTC+7.
  row(
    "2007-02-17",
    2007,
    "M01",
    1,
    [published(HND), published(BOARD)],
    [CHECK],
  ),
  // China's 2008-11-28.
  row("2008-11-27", 2008, "M11", 1, [published(VNE)], [CHECK]),
  // Recent leap months, the same as China's.
  row("2023-03-22", 2023, "M02L", 1, [COMPUTED], [CHECK]),
  row("2025-07-25", 2025, "M06L", 1, [COMPUTED], [CHECK]),
  // The current year.
  row("2026-02-17", 2026, "M01", 1, [COMPUTED], [CHECK]),
  // China's 2030-02-03 and 2053-02-19.
  row(
    "2030-02-02",
    2030,
    "M01",
    1,
    [published(HND), published(BOARD)],
    [CHECK],
  ),
  row(
    "2053-02-18",
    2053,
    "M01",
    1,
    [published(HND), published(BOARD)],
    [CHECK],
  ),
  // The last day on China's offset, the first month under the new rule (29 days), and the day
  // before Tết 1968.
  row("1967-12-30", 1967, "M11", 29, [COMPUTED], [CHECK]),
  row("1967-12-31", 1967, "M12", 1, [COMPUTED], [CHECK]),
  row("1968-01-28", 1967, "M12", 29, [COMPUTED], [CHECK]),
  // The last table day and the first mean-motion day.
  row("2103-02-06", 2102, "M12", 29, [COMPUTED], [CHECK]),
  row("2103-02-07", 2103, "M01", 1, [COMPUTED]),
];

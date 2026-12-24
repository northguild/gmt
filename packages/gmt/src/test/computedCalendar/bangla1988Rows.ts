import { gazette, inText, row, type BanglaOracleFields } from "./banglaRows";
import type { OracleRow } from "./oracle";

/**
 * Dates printed while or about the rule "1988": 32 rows, each read by eye from the source.
 *
 * Left out on purpose:
 * - The notice of 28 December 1992 (file 275-Law-1992) prints 15 Ogrohayon 1399. The rule gives
 *   14 Poush, a month later, so at least its month is a misprint.
 * - Notices of the Bangla year 1394. No rule here covers it: 25 October 1987 is printed 7 Kartik
 *   (file 260-Law-1987), where the rule "1988" gives 9 Kartik.
 */
export const bangla1988Rows: readonly OracleRow<BanglaOracleFields>[] = [
  row("1988-04-17", 1395, "M01", 4, [gazette("1988-04-17", "089-Law-1988")]),
  row("1988-05-12", 1395, "M01", 29, [gazette("1988-05-12", "115-Law-1988")]),
  row("1988-10-30", 1395, "M07", 15, [gazette("1988-10-30", "319-Law-1988")]),
  row("1989-04-15", 1396, "M01", 2, [gazette("1989-04-15", "113-Law-1989")]),
  row("1989-10-04", 1396, "M06", 19, [inText("1989-10-04", "112-Law-1991")]),
  row("1990-02-25", 1396, "M11", 13, [gazette("1990-02-25", "080-Law-1990")]),
  row("1990-03-28", 1396, "M12", 14, [gazette("1990-03-28", "131-Law-1990")]),
  row("1990-04-11", 1396, "M12", 28, [gazette("1990-04-11", "151-Law-1990")]),
  row("1990-04-14", 1396, "M12", 31, [gazette("1990-04-14", "160-Law-1990")]),
  row("1990-04-16", 1397, "M01", 2, [gazette("1990-04-16", "158-Law-1990")]),
  row("1990-04-23", 1397, "M01", 9, [gazette("1990-04-23", "165-Law-1990")]),
  row("1990-07-25", 1397, "M04", 9, [gazette("1990-07-25", "284-Law-1990")]),
  row("1991-01-30", 1397, "M10", 16, [gazette("1991-01-30", "051-Law-1991")]),
  row("1991-04-06", 1397, "M12", 22, [gazette("1991-04-06", "112-Law-1991")]),
  row("1991-04-20", 1398, "M01", 6, [
    gazette("1991-04-20", "118-Law-1991"),
    gazette("1991-04-20", "119-Law-1991"),
  ]),
  row("1991-04-21", 1398, "M01", 7, [gazette("1991-04-21", "120-Law-1991")]),
  row("1991-06-12", 1398, "M02", 28, [inText("1991-06-12", "041-Law-1992")]),
  row("1991-08-18", 1398, "M05", 2, [gazette("1991-08-18", "252-Law-1991")]),
  row("1991-12-31", 1398, "M09", 16, [gazette("1991-12-31", "395-Law-1991")]),
  row("1992-02-17", 1398, "M11", 4, [gazette("1992-02-17", "041-Law-1992")]),
  row("1992-03-14", 1398, "M11", 30, [gazette("1992-03-14", "058-Law-1992")]),
  row("1992-03-17", 1398, "M12", 3, [gazette("1992-03-17", "061-Law-1992")]),
  row("1992-03-24", 1398, "M12", 10, [
    gazette("1992-03-24", "065-Law-1992"),
    gazette("1992-03-24", "066-Law-1992"),
  ]),
  row("1992-03-31", 1398, "M12", 17, [gazette("1992-03-31", "071-Law-1992")]),
  row("1992-04-28", 1399, "M01", 15, [gazette("1992-04-28", "093-Law-1992")]),
  row("1992-07-30", 1399, "M04", 15, [gazette("1992-07-30", "192-Law-1992")]),
  row("1993-04-28", 1400, "M01", 15, [gazette("1993-04-28", "079-Law-1993")]),
  row("1993-06-10", 1400, "M02", 27, [inText("1993-06-10", "120-Law-1994")]),
  row("1993-10-26", 1400, "M07", 11, [gazette("1993-10-26", "213-Law-1993")]),
  row("1994-03-29", 1400, "M12", 15, [gazette("1994-03-29", "109-Law-1994")]),
  row("1994-03-31", 1400, "M12", 17, [gazette("1994-03-31", "110-Law-1994")]),
  row("1994-04-11", 1400, "M12", 28, [gazette("1994-04-11", "117-Law-1994")]),
];

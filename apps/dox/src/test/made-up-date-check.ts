/** The printed date check bound to the made-up calendar. */
import type { DayLib } from "~/lib/day-lib";
import { printedDateCheck } from "~/lib/printed-date-check";
import {
  dateOf,
  madeUpBuild,
  VARIANTS,
  type MadeUpDate,
} from "./made-up-calendar";

export const madeUpCheck = printedDateCheck({
  variants: VARIANTS,
  customId: "custom",
  presets: [
    {
      id: "pair",
      label: "A pair",
      description: "",
      year: "2001",
      monthCode: "M02",
      day: "3",
      date: "2001-02-03",
    },
  ],
  build: madeUpBuild,
  read(lib: DayLib, iso) {
    const date = dateOf(lib, iso);
    return date === null
      ? { kind: "refused", calls: [] }
      : { kind: "read", dates: [date], calls: [] };
  },
  monthCodeOf: (date: MadeUpDate | null) => date?.monthCode ?? "",
});

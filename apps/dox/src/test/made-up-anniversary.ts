/** The anniversary family bound to the made-up calendar. */
import { anniversaryDates } from "~/lib/anniversary-dates";
import {
  dateOf,
  isoOf,
  madeUpBuild,
  VARIANTS,
  type MadeUpDate,
} from "./made-up-calendar";

export const madeUpAnniversary = anniversaryDates({
  variants: VARIANTS,
  customId: "custom",
  presets: [
    {
      id: "first",
      label: "First",
      description: "",
      year: "2001",
      monthCode: "M02",
      day: "3",
      later: 1,
      overflow: "constrain",
    },
  ],
  build: madeUpBuild,
  dateIn: (lib, iso): MadeUpDate | null => dateOf(lib, iso),
  /* A second-month date has no later date, which shows the empty answer. */
  add(lib, iso, years) {
    const date = dateOf(lib, iso)!;
    const result =
      date.monthCode === "M02"
        ? ""
        : isoOf(date.year + years, date.monthCode, date.day);
    return { result, call: { call: `add(${iso})`, result } };
  },
  diff(_lib, from, to) {
    const result = `${from}/${to}`;
    return { result, call: { call: `diff(${from})`, result } };
  },
});

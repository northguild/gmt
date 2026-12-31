import { addDate, getDayOfYear } from "@northguild/gmt/plain/calculate";
import { GMT_CALENDARS } from "../data/calendar-coverage";
import {
  calendarForDay,
  dayCalendars,
  leftOutSentence,
  loadWriter,
  rangeLine,
  stepCalendar,
} from "./calendar-of-the-day";

const { offered, leftOut } = dayCalendars();

describe("the calendar of the day", () => {
  it("offers every calendar in alphabetical order, but those with no example value", () => {
    const names = offered.map((c) => c.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "en")));
    expect(offered.length + leftOut.length).toBe(GMT_CALENDARS.length);
    expect(leftOutSentence(leftOut)).toContain("Islamic (crescent visibility)");
    expect(leftOutSentence([])).toBe("");
  });

  it.each(["2028-01-01", "2028-12-31"])(
    "picks a calendar that has the date on %s",
    async (iso) => {
      const calendar = calendarForDay(getDayOfYear(iso)!, iso, offered);
      const write = await loadWriter(calendar);
      expect(write(iso).text).toBeTruthy();
    },
  );

  it("opens on each calendar on some day of a year", () => {
    const opened = new Set(
      Array.from({ length: 365 }, (_, i) => {
        const iso = addDate("2027-01-01", { days: i });
        return calendarForDay(getDayOfYear(iso)!, iso, offered).id;
      }),
    );
    expect(opened.size).toBe(offered.length);
  });

  it("agrees with itself on one date", () => {
    expect(calendarForDay(100, "2027-04-10", offered)).toBe(
      calendarForDay(100, "2027-04-10", offered),
    );
  });

  it("passes over a calendar with no date for the day", () => {
    const at = offered.findIndex((c) => c.id === "nepal-sambat");
    const picked = calendarForDay(at + 1, "1900-01-01", offered);
    expect(picked).toBe(stepCalendar(offered, "nepal-sambat", 1));
    expect(rangeLine(offered[at]!)).not.toBe("");
  });

  it("steps around the ends of the list", () => {
    const last = offered[offered.length - 1]!;
    expect(stepCalendar(offered, offered[0]!.id, -1)).toBe(last);
    expect(stepCalendar(offered, last.id, 1)).toBe(offered[0]);
  });

  it("writes a date in every calendar it offers", async () => {
    const written = await Promise.all(
      offered.map(async (c) => {
        const { call, text } = (await loadWriter(c))("2026-12-28");
        return [c.id, call, text] as const;
      }),
    );
    expect(written.filter(([, call, text]) => !call || !text)).toEqual([]);
  });
});

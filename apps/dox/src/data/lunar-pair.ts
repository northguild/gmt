/**
 * The two calendars the lunar comparison tools set side by side. Content, not a shared piece:
 * each tool's mount and page tool pass it in. To compare Korea's calendar, put `"dangi"` here.
 */
import type { LunarCalendarId } from "~/lib/lunar-calendars";

export const COMPARED = [
  "vietnamese",
  "chinese",
] as const satisfies readonly LunarCalendarId[];

export { lunisolarDateAdd, lunisolarDateUntil } from "./arithmetic";
export {
  type IsoDate,
  lunisolarDateFromFields,
  type LunisolarDateFields,
  lunisolarFieldsOf,
  type LunisolarFields,
} from "./fields";
export { type Lunisolar, lunisolarYear, type LunisolarYear } from "./yearData";

/** Whether `calendar` is one of the two calendars GMT computes itself (`chinese`, `dangi`). */
export function isLunisolar(calendar: string): calendar is "chinese" | "dangi" {
  return calendar === "chinese" || calendar === "dangi";
}

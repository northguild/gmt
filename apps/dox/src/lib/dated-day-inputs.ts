/**
 * The first section of a tool that reads one day of a month: the preset, the date between its month
 * arrows and a slider over the days round it. A tool states its presets and its slider once. A
 * tool whose picture picks the day leaves the slider out and may step the date by a day.
 */
import { idScope, html, type SafeHtml } from "~/widgets/builders";
import dayControls from "~/widgets/families/calendrical/day-controls.module.css";
import { monthInputs } from "~/widgets/families/calendrical/month-stepper";
import { range } from "~/widgets/primitives/range/range";
import { TODAY_PRESET_ID, type DatedArgs } from "./dated-presets";

export function datedDayInputs(tool: {
  matchPreset(date: string, today: string): string;
  options: Parameters<typeof monthInputs>[0]["options"];
  heading?: string;
  dateLabel?: string;
  unit?: "day" | "month";
  day?: {
    label: string;
    max: number;
    value: number;
    ends: readonly [string, string];
  };
}): (
  id: ReturnType<typeof idScope>,
  args: DatedArgs,
  date: string,
) => SafeHtml {
  return (id, args, date) => {
    // With nothing asked for, the menu says today; the server never bakes in the reader's day.
    const unset = args.date === undefined && args.preset === undefined;
    const { day, matchPreset: _, options, ...words } = tool;
    return monthInputs({
      id,
      date,
      styles: dayControls,
      preset: unset ? TODAY_PRESET_ID : tool.matchPreset(date, ""),
      options,
      ...words,
      ...(day === undefined
        ? {}
        : {
            more: html`<div class="${dayControls.wide}">${range({
              id: id("day"),
              label: day.label,
              min: 0,
              max: day.max,
              step: 1,
              value: day.value,
              valueText: "–",
              ends: day.ends,
            })}</div>`,
          }),
    });
  };
}

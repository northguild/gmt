// @vitest-environment jsdom
import { renderCalendarConverterTemplate } from "./calendar-converter-mount";
import { renderCalendarLagRulerTemplate } from "./calendar-lag-ruler-mount";
import { renderFixedFeastFinderTemplate } from "./fixed-feast-finder-mount";
import { renderNineteenDayYearTemplate } from "./nineteen-day-year-mount";
import { renderTwinBirthdaysFinderTemplate } from "./twin-birthdays-finder-mount";
import { renderSunsetDaySwitchTemplate } from "./sunset-day-switch-mount";
import { renderHolidayRuleBuilderTemplate } from "./holiday-rule-builder-mount";
import { renderLeapDayBirthdayTemplate } from "./leap-day-birthday-mount";
import { renderLunarAnniversaryDatesTemplate } from "./lunar-anniversary-dates-mount";
import { renderLunarBirthdayTemplate } from "./lunar-birthday-mount";
import { renderLunarCalendarsComparedTemplate } from "./lunar-calendars-compared-mount";
import { renderLunarWallCalendarTemplate } from "./lunar-wall-calendar-mount";
import { renderLunarNewYearFinderTemplate } from "./lunar-new-year-finder-mount";
import { renderMovingFeastsTemplate } from "./moving-feasts-mount";
import { renderObservanceComparatorTemplate } from "./observance-comparator-mount";
import { readReadouts } from "./plates-readout-reading";

const sites = (platesId = "t-plates", sentenceId = "t-sentence") => [
  { platesId, sentenceId },
];

describe("every tool's plates readout", () => {
  it("reads the same at each site", () => {
    const all = {
      "calendar-converter": readReadouts(
        renderCalendarConverterTemplate("t", {}),
        sites(),
      ),
      "lunar-birthday": readReadouts(
        renderLunarBirthdayTemplate("t", {}),
        sites(),
      ),
      "lunar-new-year-finder": readReadouts(
        renderLunarNewYearFinderTemplate("t", {}),
        sites(),
      ),
      "leap-day-birthday": readReadouts(
        renderLeapDayBirthdayTemplate("t", {}),
        sites(),
      ),
      "moving-feasts": readReadouts(renderMovingFeastsTemplate("t", {}), [
        ...sites("t-plates", "t-year-sentence"),
        ...sites("t-nth-plate", "t-nth-sentence"),
      ]),
      "calendar-lag-ruler": readReadouts(
        renderCalendarLagRulerTemplate("t", {}),
        sites(),
      ),
      "fixed-feast-finder": readReadouts(
        renderFixedFeastFinderTemplate("t", {}),
        sites(),
      ),
      "nineteen-day-year": readReadouts(
        renderNineteenDayYearTemplate("t", {}),
        sites(),
      ),
      "twin-birthdays-finder": readReadouts(
        renderTwinBirthdaysFinderTemplate("t", {}),
        sites(),
      ),
      "sunset-day-switch": readReadouts(
        renderSunsetDaySwitchTemplate("t", {}),
        sites(),
      ),
      "lunar-calendars-compared": readReadouts(
        renderLunarCalendarsComparedTemplate("t", {}),
        sites(),
      ),
      "lunar-anniversary-dates": readReadouts(
        renderLunarAnniversaryDatesTemplate("t", {}),
        sites(),
      ),
      "lunar-wall-calendar": readReadouts(
        renderLunarWallCalendarTemplate("t", {}),
        sites(),
      ),
      "observance-comparator": readReadouts(
        renderObservanceComparatorTemplate("t", {}),
        sites("t-plates", "t-year-sentence"),
      ),
      "holiday-rule-builder": readReadouts(
        renderHolidayRuleBuilderTemplate("t", {}),
        sites("t-plates", "t-year-sentence"),
      ),
    };
    expect(all).toMatchInlineSnapshot(`
      {
        "calendar-converter": [
          {
            "captions": [
              "Written as",
              "Year",
              "Month code",
              "Day",
            ],
            "gate": null,
            "grows": true,
            "lead": false,
            "slotId": "t-plates",
            "statusId": "t-sentence",
            "statusLabel": "Summary",
            "statusNext": true,
            "values": [
              "⟨ NO SIGNAL ⟩",
              "",
              "⟨ NO SIGNAL ⟩",
              "",
              "⟨ NO SIGNAL ⟩",
              "",
              "⟨ NO SIGNAL ⟩",
              "",
            ],
          },
        ],
        "calendar-lag-ruler": [
          {
            "captions": [
              "Julian",
              "Revised Julian",
            ],
            "gate": "hold",
            "grows": true,
            "lead": false,
            "slotId": "t-plates",
            "statusId": "t-sentence",
            "statusLabel": "Summary",
            "statusNext": true,
            "values": [
              "⟨ NO SIGNAL ⟩",
              "",
              "⟨ NO SIGNAL ⟩",
              "",
            ],
          },
        ],
        "fixed-feast-finder": [
          {
            "captions": [
              "Gregorian",
              "Julian",
              "Revised Julian",
            ],
            "gate": "hold",
            "grows": true,
            "lead": false,
            "slotId": "t-plates",
            "statusId": "t-sentence",
            "statusLabel": "Summary",
            "statusNext": true,
            "values": [
              "⟨ NO SIGNAL ⟩",
              "",
              "⟨ NO SIGNAL ⟩",
              "",
              "⟨ NO SIGNAL ⟩",
              "",
            ],
          },
        ],
        "holiday-rule-builder": [
          {
            "captions": [
              "Closed days",
              "Moved",
              "Weekend",
            ],
            "gate": null,
            "grows": true,
            "lead": false,
            "slotId": "t-plates",
            "statusId": "t-year-sentence",
            "statusLabel": "Year summary",
            "statusNext": true,
            "values": [
              "no result",
              "",
              "0",
              "observed on another day",
              "Sat, Sun",
              "closed every week",
            ],
          },
        ],
        "leap-day-birthday": [
          {
            "captions": [
              "Stored as",
              "Reads as",
              "In that year",
            ],
            "gate": null,
            "grows": true,
            "lead": false,
            "slotId": "t-plates",
            "statusId": "t-sentence",
            "statusLabel": "Summary",
            "statusNext": true,
            "values": [
              "⟨ NO SIGNAL ⟩",
              "",
              "⟨ NO SIGNAL ⟩",
              "",
              "⟨ NO SIGNAL ⟩",
              "",
            ],
          },
        ],
        "lunar-anniversary-dates": [
          {
            "captions": [
              "Vietnamese",
              "Chinese",
              "Days apart",
            ],
            "gate": "hold",
            "grows": true,
            "lead": false,
            "slotId": "t-plates",
            "statusId": "t-sentence",
            "statusLabel": "Summary",
            "statusNext": true,
            "values": [
              "⟨ NO SIGNAL ⟩",
              "",
              "⟨ NO SIGNAL ⟩",
              "",
              "⟨ NO SIGNAL ⟩",
              "",
            ],
          },
        ],
        "lunar-birthday": [
          {
            "captions": [
              "Born on",
              "Month",
              "In that year",
            ],
            "gate": null,
            "grows": true,
            "lead": false,
            "slotId": "t-plates",
            "statusId": "t-sentence",
            "statusLabel": "Summary",
            "statusNext": true,
            "values": [
              "⟨ NO SIGNAL ⟩",
              "",
              "⟨ NO SIGNAL ⟩",
              "",
              "⟨ NO SIGNAL ⟩",
              "",
            ],
          },
        ],
        "lunar-calendars-compared": [
          {
            "captions": [
              "Tết",
              "Chinese New Year",
              "Days apart",
            ],
            "gate": "hold",
            "grows": true,
            "lead": false,
            "slotId": "t-plates",
            "statusId": "t-sentence",
            "statusLabel": "Summary",
            "statusNext": true,
            "values": [
              "",
              "",
              "",
              "",
              "",
              "",
            ],
          },
        ],
        "lunar-new-year-finder": [
          {
            "captions": [
              "Chinese New Year",
              "Seollal",
              "Leap month",
            ],
            "gate": null,
            "grows": true,
            "lead": false,
            "slotId": "t-plates",
            "statusId": "t-sentence",
            "statusLabel": "Summary",
            "statusNext": true,
            "values": [
              "⟨ NO SIGNAL ⟩",
              "",
              "⟨ NO SIGNAL ⟩",
              "",
              "⟨ NO SIGNAL ⟩",
              "",
            ],
          },
        ],
        "lunar-wall-calendar": [
          {
            "captions": [
              "Vietnamese",
              "Chinese",
              "Calendars",
            ],
            "gate": "hold",
            "grows": true,
            "lead": false,
            "slotId": "t-plates",
            "statusId": "t-sentence",
            "statusLabel": "Summary",
            "statusNext": true,
            "values": [
              "⟨ NO SIGNAL ⟩",
              "",
              "⟨ NO SIGNAL ⟩",
              "",
              "⟨ NO SIGNAL ⟩",
              "",
            ],
          },
        ],
        "moving-feasts": [
          {
            "captions": [
              "Gregorian Easter",
              "Julian Easter",
              "Apart",
            ],
            "gate": null,
            "grows": true,
            "lead": true,
            "slotId": "t-plates",
            "statusId": "t-year-sentence",
            "statusLabel": "Easter summary",
            "statusNext": true,
            "values": [
              "",
              "Gregorian computus",
              "",
              "Julian computus, Gregorian date",
              "",
              "",
            ],
          },
          {
            "captions": [
              "Date",
            ],
            "gate": null,
            "grows": true,
            "lead": false,
            "slotId": "t-nth-plate",
            "statusId": "t-nth-sentence",
            "statusLabel": "Date summary",
            "statusNext": true,
            "values": [
              "",
              "",
            ],
          },
        ],
        "nineteen-day-year": [
          {
            "captions": [
              "Badíʿ day",
              "ISO date",
              "Extra days",
            ],
            "gate": "hold",
            "grows": true,
            "lead": false,
            "slotId": "t-plates",
            "statusId": "t-sentence",
            "statusLabel": "Summary",
            "statusNext": true,
            "values": [
              "⟨ NO SIGNAL ⟩",
              "",
              "⟨ NO SIGNAL ⟩",
              "",
              "⟨ NO SIGNAL ⟩",
              "",
            ],
          },
        ],
        "observance-comparator": [
          {
            "captions": [
              "Columns that disagree",
              "Latest observed day",
            ],
            "gate": null,
            "grows": true,
            "lead": false,
            "slotId": "t-plates",
            "statusId": "t-year-sentence",
            "statusLabel": "Year summary",
            "statusNext": true,
            "values": [
              "⟨ NO SIGNAL ⟩",
              "",
              "⟨ NO SIGNAL ⟩",
              "",
            ],
          },
        ],
        "sunset-day-switch": [
          {
            "captions": [
              "Badíʿ day",
              "Ends at sunset on",
            ],
            "gate": "hold",
            "grows": true,
            "lead": false,
            "slotId": "t-plates",
            "statusId": "t-sentence",
            "statusLabel": "Summary",
            "statusNext": true,
            "values": [
              "⟨ NO SIGNAL ⟩",
              "",
              "⟨ NO SIGNAL ⟩",
              "",
            ],
          },
        ],
        "twin-birthdays-finder": [
          {
            "captions": [
              "Birth of the Báb",
              "Birth of Baháʼu'lláh",
            ],
            "gate": "hold",
            "grows": true,
            "lead": false,
            "slotId": "t-plates",
            "statusId": "t-sentence",
            "statusLabel": "Summary",
            "statusNext": true,
            "values": [
              "⟨ NO SIGNAL ⟩",
              "",
              "⟨ NO SIGNAL ⟩",
              "",
            ],
          },
        ],
      }
    `);
  });
});

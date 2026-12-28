// @vitest-environment jsdom
import { renderCalendarConverterTemplate } from "./calendar-converter-mount";
import { renderCalendarLagRulerTemplate } from "./calendar-lag-ruler-mount";
import { renderFixedFeastFinderTemplate } from "./fixed-feast-finder-mount";
import { renderNineteenDayYearTemplate } from "./nineteen-day-year-mount";
import { renderRokuyoDayFinderTemplate } from "./rokuyo-day-finder-mount";
import { renderTwinBirthdaysFinderTemplate } from "./twin-birthdays-finder-mount";
import { renderSunsetDaySwitchTemplate } from "./sunset-day-switch-mount";
import { renderHolidayRuleBuilderTemplate } from "./holiday-rule-builder-mount";
import { renderLeapDayBirthdayTemplate } from "./leap-day-birthday-mount";
import { renderLunarAnniversaryDatesTemplate } from "./lunar-anniversary-dates-mount";
import { renderLunarBirthdayTemplate } from "./lunar-birthday-mount";
import { renderLunarCalendarsComparedTemplate } from "./lunar-calendars-compared-mount";
import { renderLunarWallCalendarTemplate } from "./lunar-wall-calendar-mount";
import { renderNewYearInsideTaguTemplate } from "./new-year-inside-tagu-mount";
import { renderAlmanacYearGridTemplate } from "./almanac-year-grid-mount";
import { renderAnnouncedMonthStartTemplate } from "./announced-month-start-mount";
import { renderRamadanAcrossYearsTemplate } from "./ramadan-across-years-mount";
import { renderCrescentMonthStartsTemplate } from "./crescent-month-starts-mount";
import { renderCrescentThresholdMapTemplate } from "./crescent-threshold-map-mount";
import { renderLosarAndTsagaanSarTemplate } from "./losar-and-tsagaan-sar-mount";
import { renderWatatYearMapTemplate } from "./watat-year-map-mount";
import { renderLentWindowTemplate } from "./lent-window-mount";
import { renderHolyDayTemplate } from "./holy-day-across-three-calendars-mount";
import { renderMoonDaysTemplate } from "./four-moon-days-planner-mount";
import { renderBuddhistYearTemplate } from "./buddhist-year-check-mount";
import { renderSkippedAndRepeatedDaysTemplate } from "./skipped-and-repeated-days-mount";
import { renderSameLunarDayTemplate } from "./same-lunar-day-mount";
import { renderWaxingAndWaningDatesTemplate } from "./waxing-and-waning-dates-mount";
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
      "rokuyo-day-finder": readReadouts(
        renderRokuyoDayFinderTemplate("t", {}),
        sites("t-counts"),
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
      "new-year-inside-tagu": readReadouts(
        renderNewYearInsideTaguTemplate("t", {}),
        sites(),
      ),
      "losar-and-tsagaan-sar": readReadouts(
        renderLosarAndTsagaanSarTemplate("t", {}),
        sites(),
      ),
      "watat-year-map": readReadouts(
        renderWatatYearMapTemplate("t", {}),
        sites(),
      ),
      "skipped-and-repeated-days": readReadouts(
        renderSkippedAndRepeatedDaysTemplate("t", {}),
        sites(),
      ),
      "same-lunar-day": readReadouts(
        renderSameLunarDayTemplate("t", {}),
        sites(),
      ),
      "almanac-year-grid": readReadouts(
        renderAlmanacYearGridTemplate("t", {}),
        sites(),
      ),
      "ramadan-across-years": readReadouts(
        renderRamadanAcrossYearsTemplate("t", {}),
        sites(),
      ),
      "announced-month-start": readReadouts(
        renderAnnouncedMonthStartTemplate("t", {}),
        sites(),
      ),
      "crescent-threshold-map": readReadouts(
        renderCrescentThresholdMapTemplate("t", {}),
        sites(),
      ),
      "crescent-month-starts": readReadouts(
        renderCrescentMonthStartsTemplate("t", {}),
        sites(),
      ),
      "waxing-and-waning-dates": readReadouts(
        renderWaxingAndWaningDatesTemplate("t", {}),
        sites(),
      ),
      "lent-window": readReadouts(renderLentWindowTemplate("t", {}), sites()),
      "holy-day-across-three-calendars": readReadouts(
        renderHolyDayTemplate("t", {}),
        sites(),
      ),
      "four-moon-days-planner": readReadouts(
        renderMoonDaysTemplate("t", {}),
        sites(),
      ),
      "buddhist-year-check": readReadouts(
        renderBuddhistYearTemplate("t", {}),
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
        "almanac-year-grid": [
          {
            "captions": [
              "First date",
              "Month and number",
              "Second date",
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
        "announced-month-start": [
          {
            "captions": [
              "Computed",
              "Announced",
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
            ],
          },
        ],
        "buddhist-year-check": [
          {
            "captions": [
              "Cambodia",
              "Laos",
              "Thailand",
              "Software calendar buddhist",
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
              "",
              "",
            ],
          },
        ],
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
        "crescent-month-starts": [
          {
            "captions": [
              "Months where all agree",
              "Largest gap",
              "M09 Ramadan starts on",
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
        "crescent-threshold-map": [
          {
            "captions": [
              "M09 Ramadan starts on",
              "Next change",
            ],
            "gate": "hold",
            "grows": true,
            "lead": false,
            "slotId": "t-plates",
            "statusId": "t-sentence",
            "statusLabel": "Summary",
            "statusNext": true,
            "values": [
              "drawing the map",
              "",
              "drawing the map",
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
        "four-moon-days-planner": [
          {
            "captions": [
              "Moon days",
              "Months in the year",
              "Days in the year",
              "First moon day",
              "Last moon day",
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
              "",
              "",
              "",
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
        "holy-day-across-three-calendars": [
          {
            "captions": [
              "Cambodia",
              "Laos",
              "Thailand",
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
        "lent-window": [
          {
            "captions": [
              "Years with the extra month",
              "Fewest days",
              "Most days",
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
        "losar-and-tsagaan-sar": [
          {
            "captions": [
              "Losar",
              "Days apart",
              "Tsagaan Sar",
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
        "new-year-inside-tagu": [
          {
            "captions": [
              "Cursor day",
              "M01 1",
              "New Year's Day",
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
        "nineteen-day-year": [
          {
            "captions": [
              "Baháʼí day",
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
        "ramadan-across-years": [
          {
            "captions": [
              "Next first day",
              "Days in the month",
              "Moves each year",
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
        "rokuyo-day-finder": [
          {
            "captions": [
              "On every resolution",
              "On some resolutions",
            ],
            "gate": "hold",
            "grows": true,
            "lead": false,
            "slotId": "t-counts",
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
        "same-lunar-day": [
          {
            "captions": [
              "Date",
              "Month and number",
              "What happened",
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
              "Step +0",
              "",
              "",
              "",
              "",
            ],
          },
        ],
        "skipped-and-repeated-days": [
          {
            "captions": [
              "Printed number",
              "ISO date",
              "Which of two",
              "Day of the month by count",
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
              "⟨ NO SIGNAL ⟩",
              "",
            ],
          },
        ],
        "sunset-day-switch": [
          {
            "captions": [
              "Baháʼí day",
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
              "Birth of Baháʼuʼlláh",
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
        "watat-year-map": [
          {
            "captions": [
              "Common",
              "Watat",
              "Big watat",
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
        "waxing-and-waning-dates": [
          {
            "captions": [
              "Written",
              "ISO date",
              "Moon phase",
              "Day of month",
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
              "⟨ NO SIGNAL ⟩",
              "",
            ],
          },
        ],
      }
    `);
  });
});

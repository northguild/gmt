// @vitest-environment jsdom
import { renderCalendarLagRulerTemplate } from "./calendar-lag-ruler-mount";
import { renderFixedFeastFinderTemplate } from "./fixed-feast-finder-mount";
import { readScanLanes } from "./scan-lanes-reading";

describe("the lag tools' scan line and lanes pager", () => {
  it("read the same at each site", () => {
    expect({
      "calendar-lag-ruler": readScanLanes(
        renderCalendarLagRulerTemplate("t", {}),
      ),
      "fixed-feast-finder": readScanLanes(
        renderFixedFeastFinderTemplate("t", {}),
      ),
    }).toMatchInlineSnapshot(`
      {
        "calendar-lag-ruler": {
          "lanesAfterScan": true,
          "rows": [
            "julian",
            "revised-julian",
          ],
          "scanAfterStatus": "status",
          "scanTag": "P",
          "scanText": "Reading years…",
        },
        "fixed-feast-finder": {
          "lanesAfterScan": true,
          "rows": [
            "gregory",
            "julian",
            "revised-julian",
          ],
          "scanAfterStatus": "status",
          "scanTag": "P",
          "scanText": "Reading years…",
        },
      }
    `);
  });
});

import { readFileSync } from "node:fs";
import path from "node:path";
import { addDate, convertDateToNanakshahiCalendar } from "@northguild/gmt";
import { MONTH_CHOICES, MONTHS, monthText } from "./nanakshahi-calendar";

describe("the Nanakshahi month names", () => {
  it("name the month codes the library returns across one year", () => {
    const codes = new Set<string>();
    for (let offset = 0; offset < 366; offset++) {
      const iso = addDate("2023-03-14", { days: offset });
      codes.add(convertDateToNanakshahiCalendar(iso)!.monthCode);
    }
    expect([...codes]).toEqual(MONTHS.map((month) => month.code));
  });

  it("are the names the guide's month table writes", () => {
    const guide = readFileSync(
      path.resolve(
        import.meta.dirname,
        "../content/docs/guides/core-date-operations/calendar-systems.mdx",
      ),
      "utf8",
    );
    const rows = [
      ...guide
        .split("## Nanakshahi dates")[1]!
        .split("\n## ")[0]!
        .matchAll(/^\| `(M\d\d)` \| (\w+) \|/gm),
    ];
    expect(rows.map(([, code, name]) => ({ code, name }))).toEqual(MONTHS);
  });

  it("writes a month with its code and name", () => {
    expect(monthText("M12")).toBe("M12 Phagun");
    expect(MONTH_CHOICES[0]).toEqual({ code: "M01", text: "M01 Chet" });
  });
});

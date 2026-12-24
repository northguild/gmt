/** @vitest-environment jsdom */
import { screen, within } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { field, idScope, textInput } from "~/widgets/builders";
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "../../test-fixture";
import {
  banglaDateFields,
  paintBanglaFields,
  readBanglaFields,
} from "./bangla-date-fields";

const id = idScope("t");

const draw = (monthCode = "M09") =>
  renderHtml(
    banglaDateFields({
      id,
      year: field({
        id: id("year"),
        label: "Bangla year",
        control: ({ id: cid }) => textInput({ id: cid, value: "1433" }),
      }),
      monthCode,
      day: "8",
    }),
  );

const part = <E extends Element = HTMLElement>(name: string) =>
  screen.getByLabelText(
    name === "year" ? "Bangla year" : name === "month" ? "Month" : "Day",
  ) as Element as E;

const month = () =>
  screen.getByRole<HTMLSelectElement>("combobox", { name: "Month" });
const day = () =>
  screen.getByRole<HTMLInputElement>("textbox", { name: "Day" });

describe("banglaDateFields", () => {
  it("labels the three controls and offers the twelve months by code and name", async () => {
    const { host } = draw();
    expect(screen.getByRole("textbox", { name: "Bangla year" })).toHaveValue(
      "1433",
    );
    expect(month()).toHaveDisplayValue("M09 Poush");
    expect(day()).toHaveValue("8");
    const options = within(month()).getAllByRole("option");
    expect(options).toHaveLength(12);
    expect(options[0]).toHaveTextContent("M01 Boishakh");
    expect(options[11]).toHaveTextContent("M12 Choitro");
    await expectNoAxeViolations(host);
  });

  it("reads the values back as typed", async () => {
    draw();
    const user = userEvent.setup();
    await user.selectOptions(month(), "M11");
    await user.clear(day());
    await user.type(day(), "x3");
    expect(readBanglaFields(part)).toEqual({
      year: "1433",
      monthCode: "M11",
      day: "x3",
    });
  });

  it("keeps a month code the list lacks", () => {
    draw("M13");
    expect(month()).toHaveValue("M13");
    paintBanglaFields(part, { year: "1430", monthCode: "M02", day: "1" });
    expect(month()).toHaveDisplayValue("M02 Joishtho");
    paintBanglaFields(part, { year: "1430", monthCode: "M99", day: "1" });
    expect(month()).toHaveValue("M99");
  });
});

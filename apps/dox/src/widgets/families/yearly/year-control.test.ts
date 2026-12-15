/**
 * @vitest-environment jsdom
 */
import { screen } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { expectNoAxeViolations, setRange } from "~/test/render-widget";
import { findWidget } from "../../root";
import { html, widget } from "../../builders";
import { idScope } from "../../builders/ids";
import { renderHtml } from "../../test-fixture";
import { wireYearControl, yearControl } from "./year-control";

const id = idScope("t");
const controls: AbortController[] = [];
afterEach(() => {
  for (const c of controls) c.abort();
  controls.length = 0;
});

function mount(
  year: string,
  stepper?: { min: number; max: number },
  span?: number,
) {
  const page = renderHtml(
    widget(
      { name: "year-demo", label: "Year demo", scope: "t" },
      html`<div>${yearControl({
        id,
        label: "Year",
        sliderLabel: "Year slider",
        year,
        ...(stepper ? { stepper } : {}),
        ...(span ? { span } : {}),
      })}</div>`,
    ),
  );
  const found = findWidget(page.host, "year-demo");
  const abort = new AbortController();
  controls.push(abort);
  const years: string[] = [];
  const control = wireYearControl(
    found.el,
    found.part,
    abort.signal,
    (y) => years.push(y),
    span,
  );
  return { page, control, years };
}

describe("yearControl", () => {
  it("is a field and a slider that name themselves", async () => {
    const { page } = mount("2030");
    expect(screen.getByRole("textbox", { name: "Year" })).toHaveValue("2030");
    expect(
      screen.getByRole("slider", { name: "Year slider" }),
    ).toBeInTheDocument();
    await expectNoAxeViolations(page.host);
  });

  it("draws the slider over the span it is given", () => {
    const { control } = mount("2030", undefined, 2000);
    expect(control.bounds.max - control.bounds.min).toBe(4000);
  });

  it("is a spin button when it has a stepper", () => {
    mount("2030", { min: 0, max: 9999 });
    expect(screen.getByRole("spinbutton", { name: "Year" })).toHaveValue(2030);
  });

  it("moves the slider when a year is typed and reports it", async () => {
    const { control, years } = mount("2030");
    const field = screen.getByRole("textbox", { name: "Year" });
    await userEvent.setup().clear(field);
    await userEvent.setup().type(field, "2000");
    expect(years.at(-1)).toBe("2000");
    expect(screen.getByRole("slider", { name: "Year slider" })).toHaveValue(
      "2000",
    );
    expect(control.bounds.max - control.bounds.min).toBe(200);
  });

  it("writes the field when the slider moves", () => {
    const { control, years } = mount("2030");
    const slider = screen.getByRole("slider", { name: "Year slider" });
    setRange(slider, control.bounds.min + 5);
    expect(years.at(-1)).toBe(String(control.bounds.min + 5));
    expect(screen.getByRole("textbox", { name: "Year" })).toHaveValue(
      String(control.bounds.min + 5),
    );
  });

  it("sets both without reporting a year", () => {
    const { control, years } = mount("2030");
    control.set("2031");
    expect(screen.getByRole("textbox", { name: "Year" })).toHaveValue("2031");
    expect(years).toEqual([]);
  });
});

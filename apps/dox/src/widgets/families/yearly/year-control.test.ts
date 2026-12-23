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
import { wireYearControl, yearControl, type YearRange } from "./year-control";

const id = idScope("t");
const controls: AbortController[] = [];
afterEach(() => {
  for (const c of controls) c.abort();
  controls.length = 0;
});

function mount(
  year: string,
  stepper?: { min: number; max: number },
  range: YearRange = {},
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
        ...range,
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
    range,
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
    const { control } = mount("2030", undefined, { span: 2000 });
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

  describe("with bounds", () => {
    const bounds = { min: 172, max: 361 };

    it("keeps the slider and the stepper inside them", () => {
      const { control } = mount("183", bounds, { bounds });
      expect(control.bounds).toEqual(bounds);
      const slider = screen.getByRole("slider", { name: "Year slider" });
      expect(slider).toHaveAttribute("min", "172");
      expect(slider).toHaveAttribute("max", "361");
      const stepper = screen.getByRole("spinbutton", { name: "Year" });
      expect(stepper).toHaveAttribute("min", "172");
      expect(stepper).toHaveAttribute("max", "361");
    });

    it("stops the slider at either end, where Home and End land", () => {
      const { years } = mount("183", undefined, { bounds });
      const slider = screen.getByRole("slider", { name: "Year slider" });
      setRange(slider, 9999);
      expect(years.at(-1)).toBe("361");
      setRange(slider, 0);
      expect(years.at(-1)).toBe("172");
    });

    it("leaves a year typed outside them as the reader typed it", async () => {
      const { years } = mount("183", undefined, { bounds });
      const field = screen.getByRole("textbox", { name: "Year" });
      await userEvent.setup().clear(field);
      await userEvent.setup().type(field, "362");
      expect(field).toHaveValue("362");
      expect(years.at(-1)).toBe("362");
      expect(screen.getByRole("slider", { name: "Year slider" })).toHaveValue(
        "361",
      );
    });
  });

  it("steps one year unless the tool names a step", () => {
    mount("2030");
    expect(screen.getByRole("slider", { name: "Year slider" })).toHaveAttribute(
      "step",
      "1",
    );
  });

  it("steps by the years the tool names, on the slider and the stepper", () => {
    renderHtml(
      widget(
        { name: "year-demo", label: "Year demo", scope: "t" },
        html`<div>${yearControl({
          id,
          label: "Year",
          sliderLabel: "Year slider",
          year: "1387",
          stepper: { min: 1216, max: 1900 },
          step: 19,
        })}</div>`,
      ),
    );
    expect(screen.getByRole("slider", { name: "Year slider" })).toHaveAttribute(
      "step",
      "19",
    );
    expect(screen.getByRole("spinbutton", { name: "Year" })).toHaveAttribute(
      "step",
      "19",
    );
  });

  it("sets both without reporting a year", () => {
    const { control, years } = mount("2030");
    control.set("2031");
    expect(screen.getByRole("textbox", { name: "Year" })).toHaveValue("2031");
    expect(years).toEqual([]);
  });

  it("moves the slider's ends when re-centred, without reporting a year", () => {
    const { control, years } = mount("2030");
    control.set("2500");
    control.recentre({ min: 2450, max: 2550 });
    expect(control.bounds).toEqual({ min: 2450, max: 2550 });
    expect(screen.getByRole("slider", { name: "Year slider" })).toHaveValue(
      "2500",
    );
    expect(years).toEqual([]);
  });

  it("says whether the slider or the typed year moved", async () => {
    const page = renderHtml(
      widget(
        { name: "year-demo", label: "Year demo", scope: "t" },
        html`<div>${yearControl({
          id,
          label: "Year",
          sliderLabel: "Year slider",
          year: "2030",
        })}</div>`,
      ),
    );
    const found = findWidget(page.host, "year-demo");
    const abort = new AbortController();
    controls.push(abort);
    const sources: boolean[] = [];
    wireYearControl(found.el, found.part, abort.signal, (_, fromSlider) =>
      sources.push(fromSlider),
    );
    setRange(screen.getByRole("slider", { name: "Year slider" }), 2040);
    const field = screen.getByRole("textbox", { name: "Year" });
    await userEvent.setup().type(field, "{Backspace}1");
    expect(sources).toContain(true);
    expect(sources.at(-1)).toBe(false);
  });
});

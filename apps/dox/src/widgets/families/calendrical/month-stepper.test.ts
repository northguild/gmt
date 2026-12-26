// @vitest-environment jsdom
import { screen } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { expectNoAxeViolations } from "~/test/render-widget";
import { idScope } from "~/widgets/builders";
import { renderHtml } from "../../test-fixture";
import { monthStepper, stepButton, wireMonthStepper } from "./month-stepper";

const controller = new AbortController();
afterAll(() => controller.abort());

/** A stand-in for the library's month step: it stops at 2024-03-01. */
const step = (date: string, months: -1 | 1): string =>
  months === 1 && date === "2024-03-01"
    ? ""
    : months === 1
      ? "2024-03-01"
      : "2024-01-01";

function mount(date = "2024-02-01") {
  const { host } = renderHtml(
    monthStepper({ id: idScope("ms"), label: "Date", date }),
  );
  const onDate = vi.fn<(date: string) => void>();
  const paint = wireMonthStepper(host, controller.signal, onDate, step);
  paint(date);
  return { host, onDate, paint };
}

const previous = () => screen.getByRole("button", { name: "Previous month" });
const next = () => screen.getByRole("button", { name: "Next month" });

describe("monthStepper", () => {
  it("names the field and both arrows", async () => {
    const { host } = mount();
    expect(screen.getByLabelText("Date")).toHaveValue("2024-02-01");
    expect(previous()).toBeEnabled();
    expect(next()).toBeEnabled();
    await expectNoAxeViolations(host);
  });

  it("hands on the date an arrow steps to and the date typed", async () => {
    const user = userEvent.setup();
    const { onDate } = mount();
    await user.click(previous());
    await user.click(next());
    expect(onDate.mock.calls).toEqual([["2024-01-01"], ["2024-03-01"]]);
    await user.clear(screen.getByLabelText("Date"));
    await user.type(screen.getByLabelText("Date"), "2030-05-06");
    expect(onDate).toHaveBeenLastCalledWith("2030-05-06");
  });

  it("disables an arrow with no month to go to, and it does nothing", async () => {
    const user = userEvent.setup();
    const { onDate, paint } = mount();
    paint("2024-03-01");
    expect(next()).toHaveAttribute("aria-disabled", "true");
    expect(previous()).toHaveAttribute("aria-disabled", "false");
    await user.click(next());
    expect(onDate).not.toHaveBeenCalled();
  });

  it("leaves the field blank for a date it cannot show", () => {
    mount("+275760-09-13");
    expect(screen.getByLabelText("Date")).toHaveValue("");
  });
});

describe("stepButton", () => {
  it("is a button named by its label, with a hidden arrow", async () => {
    const { host } = renderHtml(
      stepButton({ id: "m-next", name: "next", label: "Next match" }),
    );
    expect(screen.getByRole("button", { name: "Next match" })).toBeEnabled();
    await expectNoAxeViolations(host);
  });
});

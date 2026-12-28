// @vitest-environment jsdom
import { screen, waitFor } from "@testing-library/dom";
import userEvent from "@testing-library/user-event";
import { setHtml } from "~/widgets/builders";
import { expectNoAxeViolations } from "../test/render-widget";
import {
  calendarForDay,
  dayCalendars,
  stepCalendar,
} from "./calendar-of-the-day";
import { CALENDAR_OF_THE_DAY_EXAMPLE } from "./calendar-of-the-day-example";
import {
  mountCalendarOfTheDay,
  renderCalendarOfTheDay,
} from "./calendar-of-the-day-mount";
import { ORDER_HINT } from "./calendar-systems";
import { NO_CALENDAR_DATE } from "./calendrical-text";

const TODAY = "2027-03-15";
const { offered } = dayCalendars();
const opening = calendarForDay(74, TODAY, offered);

let controller: AbortController;

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(`${TODAY}T12:00:00Z`);
  controller = new AbortController();
  const { view, samples } = CALENDAR_OF_THE_DAY_EXAMPLE;
  const main = document.createElement("main");
  setHtml(main, renderCalendarOfTheDay("calendar-of-the-day", view, samples));
  document.body.append(main);
  await mountCalendarOfTheDay(document.body, undefined, controller.signal);
});

afterEach(() => {
  controller.abort();
  document.body.replaceChildren();
  vi.useRealTimers();
});

const picker = () => screen.getByRole("combobox", { name: "Calendar" });

describe("the calendar of the day figure", () => {
  it("opens on today in the calendar of the day", () => {
    expect(screen.getByLabelText("Date")).toHaveValue(TODAY);
    expect(picker()).toHaveValue(opening.id);
    expect(picker()).toHaveAccessibleDescription(ORDER_HINT);
    expect(screen.getByRole("term")).toHaveTextContent(
      `${opening.name}, ${TODAY}`,
    );
  });

  it("moves one calendar with Next and Previous, naming where each goes", async () => {
    const user = userEvent.setup();
    const next = stepCalendar(offered, opening.id, 1);
    await user.click(
      screen.getByRole("button", { name: `Next: ${next.name}` }),
    );
    await waitFor(() =>
      expect(screen.getByRole("term")).toHaveTextContent(next.name),
    );
    expect(picker()).toHaveValue(next.id);
    await user.click(
      screen.getByRole("button", { name: `Previous: ${opening.name}` }),
    );
    expect(picker()).toHaveValue(opening.id);
  });

  it("says a date outside a calendar's range has none, in plain words", async () => {
    const user = userEvent.setup();
    await user.selectOptions(picker(), "nepal-sambat");
    await user.clear(screen.getByLabelText("Date"));
    await user.type(screen.getByLabelText("Date"), "1900-01-01");
    expect(
      await screen.findByText(NO_CALENDAR_DATE, { ignore: "[aria-hidden]" }),
    ).toBeInTheDocument();
  });

  it("has no accessibility violations", async () => {
    await expectNoAxeViolations(document.body);
  });
});

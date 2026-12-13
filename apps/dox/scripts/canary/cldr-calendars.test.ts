import { sweptCalendars } from "../../../../scripts/lib/cldr-locales.mjs";

/**
 * The calendars both weekly CLDR sweeps hand to GMT's guards (#633). `islamic` and `islamic-rgsa`
 * were removed by the Intl era and month code proposal, and `Temporal.PlainDate.withCalendar`
 * refuses them since temporal-polyfill 1.0.9. GMT never gives them to an engine as they are (D30),
 * so the sweeps skip them. Expected values come from that rule, not from the helper.
 */
const SKIPPED = ["islamic", "islamic-rgsa"];

describe("sweptCalendars", () => {
  it.each`
    skipped
    ${"islamic"}
    ${"islamic-rgsa"}
  `("the default list leaves out $skipped", ({ skipped }) => {
    expect(sweptCalendars(null)).not.toContain(skipped);
  });

  it("the default list keeps every other calendar the engine supports, in engine order", () => {
    expect(sweptCalendars(null)).toEqual(
      Intl.supportedValuesOf("calendar").filter((c) => !SKIPPED.includes(c)),
    );
  });

  it("the default list keeps islamic-tbla, which is swept on its own", () => {
    expect(sweptCalendars(null)).toContain("islamic-tbla");
  });

  it.each`
    given
    ${["islamic"]}
    ${["islamic-rgsa"]}
    ${["islamic", "islamic-rgsa"]}
  `("an explicit list of $given sweeps nothing", ({ given }) => {
    expect(sweptCalendars(given)).toEqual([]);
  });

  it("an explicit list loses only the two ids and keeps its order", () => {
    expect(
      sweptCalendars(["islamic", "islamic-tbla", "gregory", "islamic-rgsa"]),
    ).toEqual(["islamic-tbla", "gregory"]);
  });
});

/**
 * @vitest-environment jsdom
 */
import {
  WIDGET_REGISTRY,
  type AnyWidgetEntry,
} from "~/components/ask/widget-registry";
import { installJsdomShims } from "~/test/jsdom-shims";
import { expectPrintedPreset, printedFields } from "~/test/printed-date-page";
import { expectNoAxeViolations, renderWidget } from "~/test/render-widget";
import { PRINTED_PRESETS } from "~/data/printed-nanakshahi-date-check-presets";
import type { PrintedNanakshahiDateCheckArgs } from "./printed-nanakshahi-date-check";

installJsdomShims();

const entry = WIDGET_REGISTRY[
  "showPrintedNanakshahiDateCheck"
] as AnyWidgetEntry;

let live: Awaited<ReturnType<typeof renderWidget>> | null = null;
afterEach(() => {
  live?.destroy();
  live = null;
});

async function mount(args: PrintedNanakshahiDateCheckArgs = {}) {
  live = await renderWidget(entry, { args });
  return live;
}

const fields = printedFields("Nanakshahi year");
const { year, month, day, date, preset, answer } = fields;

const CALENDAR = "The Nanakshahi calendar of 2003";

describe("the Printed Nanakshahi Date Check", () => {
  it("opens on the leap day pair", async () => {
    const w = await mount();
    expect(year()).toHaveValue("555");
    expect(month()).toHaveDisplayValue("M12 Phagun");
    expect(day()).toHaveValue("31");
    expect(date()).toHaveValue("2024-03-13");
    expect(answer(`${CALENDAR} gives this pair.`)).toBeInTheDocument();
    await expectNoAxeViolations(w.root);
  });

  it.each(PRINTED_PRESETS.map((p) => [p.id, p] as const))(
    "sets and keeps preset %s",
    async (_, p) => {
      await expectPrintedPreset(await mount(), fields, p);
    },
  );

  it("answers each edit", async () => {
    const { user } = await mount();
    await user.clear(date());
    expect(answer(`${CALENDAR} gives this ISO date.`)).toBeInTheDocument();
    await user.clear(year());
    await user.type(year(), "556");
    expect(answer(`${CALENDAR} has no such day in 556.`)).toBeInTheDocument();
    await user.type(year(), "x");
    expect(answer("⟨ NO SIGNAL — invalid input ⟩")).toBeInTheDocument();
    expect(preset()).toHaveDisplayValue("Custom");
  });

  it("shows a refused ISO date on its own field", async () => {
    await mount({ year: 555, monthCode: "M12", day: 31, date: "2024-02-30" });
    expect(date()).toBeInvalid();
    expect(date()).toHaveAccessibleDescription("⟨ NO SIGNAL — date refused ⟩");
  });
});

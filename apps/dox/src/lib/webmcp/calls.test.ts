/**
 * A tool's description ends with the library functions it calls, so the list must hold every one.
 * Each tool runs here on its example, on no args and on every value of each choice it offers, with
 * every library function recorded. A name written with `X` stands for the calendars the list
 * names after "where X is".
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { COMPUTED_CALENDARS } from "~/data/computed-rule-calendars";
import type { PageToolDef } from "./page-tool";

const called = new Set<string>();

const { exports: subpaths } = JSON.parse(
  readFileSync(
    path.resolve(
      import.meta.dirname,
      "../../../../../packages/gmt/package.json",
    ),
    "utf8",
  ),
) as { exports: Record<string, unknown> };

for (const key of Object.keys(subpaths)) {
  if (key === "." || key.includes("*") || key.endsWith(".json")) continue;
  vi.doMock(`@northguild/gmt/${key.slice(2)}`, async (original) =>
    Object.fromEntries(
      Object.entries((await original()) as object).map(([name, value]) => [
        name,
        // Constants and classes pass through; a function starts with a lower-case letter.
        typeof value === "function" && /^[a-z]/.test(name)
          ? (...args: unknown[]) => {
              called.add(name);
              return (value as (...all: unknown[]) => unknown)(...args);
            }
          : value,
      ]),
    ),
  );
}

/** Whether the list names a function, spelled out or with `X` for one of its calendars. */
function lists(calls: readonly string[], name: string): boolean {
  const text = calls.join(", ");
  const words: string[] = text.match(/[A-Za-z0-9]+/g) ?? [];
  if (words.includes(name)) return true;
  const calendars = /where X is (.+)$/.exec(text)?.[1]?.split(/, | or /) ?? [];
  return calendars.some((calendar) =>
    words.includes(name.replace(`${calendar}Calendar`, "XCalendar")),
  );
}

/** The args to run a tool on: its example, none, and each value of each choice. */
function inputsOf(def: PageToolDef): unknown[] {
  const schema = z.toJSONSchema(def.input, { io: "input" }) as {
    properties?: Record<string, { enum?: unknown[] }>;
  };
  return [
    def.example,
    {},
    ...Object.entries(schema.properties ?? {}).flatMap(([key, property]) =>
      (property.enum ?? []).flatMap((value) => [
        { [key]: value },
        { ...(def.example as object), [key]: value },
      ]),
    ),
  ];
}

/** A computed rule for every calendar and cycle: the last day, so each calendar's calls all run. */
const COMPUTED_RULES = [
  ...COMPUTED_CALENDARS.map((c) => ({
    kind: "computedFixed",
    name: c.id,
    calendar: c.id,
    version: c.version?.choices[0]?.value,
    fortnight: c.fortnights?.[0]?.value,
    monthCode: "M01",
    day: -1,
  })),
  { kind: "computedCycle", name: "p", cycle: "balinese-pawukon", wuku: 11 },
  { kind: "computedCycle", name: "w", cycle: "javanese-weton", pasaran: 5 },
].map((rule) =>
  rule.kind === "computedCycle" ? { ...rule, dayOfWeek: 3 } : rule,
);

const tools = import.meta.glob<{ def: PageToolDef }>("./tools/*.ts");

describe("the calls a tool lists", () => {
  it("runs a computed holiday rule in every calendar, and names what it ran", async () => {
    const { def } = await tools["./tools/holiday-rule-builder.ts"]!();
    called.clear();
    for (const rule of COMPUTED_RULES) {
      const args = def.input.parse({ rules: [rule], year: 2026 });
      await def.run(args as never, new AbortController().signal);
    }
    const ran = COMPUTED_CALENDARS.flatMap((c) => [
      `convertDateTo${c.fn}Calendar`,
      `buildDateFrom${c.fn}CalendarYear`,
    ]);
    expect(ran.filter((name) => !called.has(name))).toEqual([]);
    // The two calendar functions are named once, with X for the rule's calendar.
    for (const template of ["convertDateToXCalendar", "XCalendarYear"]) {
      expect(def.calls.join(" ")).toContain(template);
    }
    expect(
      [...called].filter(
        (name) => !ran.includes(name) && !lists(def.calls, name),
      ),
    ).toEqual([]);
  });

  it.each(Object.keys(tools))(
    "%s names every library function it runs",
    async (file) => {
      const { def } = await tools[file]!();
      called.clear();
      for (const input of inputsOf(def)) {
        const parsed = def.input.safeParse(input);
        if (parsed.success)
          await def.run(parsed.data as never, new AbortController().signal);
      }
      expect([...called].filter((name) => !lists(def.calls, name))).toEqual([]);
    },
  );
});

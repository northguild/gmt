/**
 * A tool's description ends with the library functions it calls, so the list must hold every one.
 * Each tool runs here on its example, on no args and on every value of each choice it offers, with
 * every library function recorded. A name written with `X` stands for the calendars the list
 * names after "where X is".
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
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

const tools = import.meta.glob<{ def: PageToolDef }>("./tools/*.ts");

describe("the calls a tool lists", () => {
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

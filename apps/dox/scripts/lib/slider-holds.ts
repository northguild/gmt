/**
 * The hold test of the tools with a preset menu and a slider: the in-page sweep, the key and drag
 * checks, and `defineSliderHolds`, which runs them for one tool at four widths in both themes.
 */
import type { BrowserType, ElementHandle, Page } from "@playwright/test";
import type { ExpectStatic } from "vitest";
import {
  EPSILON,
  type Box,
  builtSite,
  compareBoxes,
  engineBrowser,
  entered,
  expectPageFits,
  measureSource,
  openPage,
  settle,
  wired,
} from "./holds-kit";

type PageWithMeasure = Window & { __measure: (names: string[]) => Box[] };

/** Puts the measuring function on the page. */
const installMeasure = (page: Page, source: string) =>
  page.evaluate(`window.__measure = ${source}; undefined`);

/** The boxes the installed function finds for `names`, the status line with them. */
export const measured = (page: Page, names: string[]): Promise<Box[]> =>
  page.evaluate(
    (gates) => (window as unknown as PageWithMeasure).__measure(gates),
    names,
  );

interface SweepResult {
  moved: string[];
  /** The values whose boxes were not the first's boxes. */
  badKeys: string[];
  lastValue: string;
}

/**
 * Steps a slider through `min` to `max` inside the page: set the value, send `input`, wait one
 * frame (a rAF callback posts to a MessageChannel, so ResizeObserver callbacks, which run after
 * the frame's rAF callbacks, have run before the next task measures), then measure and compare
 * with `first`. `noun` names a step in the labels. `at`, when given, is the list of values to visit
 * instead of every step.
 */
const sweepSlider = (
  page: Page,
  slider: ElementHandle<HTMLInputElement>,
  o: {
    id: string;
    noun: string;
    first: Box[];
    names: string[];
    min: number;
    max: number;
    at?: number[];
  },
): Promise<SweepResult> =>
  page.evaluate(
    async ({ input, id, noun, first, epsilon, names, min, max, at }) => {
      const measure = (window as unknown as PageWithMeasure).__measure;
      const frame = () =>
        new Promise<void>((done) => {
          const channel = new MessageChannel();
          channel.port1.onmessage = () => {
            channel.port1.close();
            done();
          };
          requestAnimationFrame(() => channel.port2.postMessage(0));
        });
      const moved: string[] = [];
      const badKeys: string[] = [];
      const firstKeys = first.map((b) => b.key).join("|");
      // The slider's own step: a tool whose slider moves a row at a time is swept row by row.
      const by = Number(input.step) || 1;
      const steps: number[] = [];
      if (at === undefined) for (let v = min; v <= max; v += by) steps.push(v);
      for (const step of at ?? steps) {
        input.value = String(step);
        input.dispatchEvent(new Event("input", { bubbles: true }));
        await frame();
        const now = measure(names);
        const label = `${id} ${noun} ${step}`;
        if (now.map((b) => b.key).join("|") !== firstKeys) {
          badKeys.push(label);
          continue;
        }
        now.forEach((b, i) => {
          const was = first[i]!;
          if (
            Math.abs(b.width - was.width) > epsilon ||
            Math.abs(b.height - was.height) > epsilon
          ) {
            moved.push(
              `${label} ${b.key}: ${was.width}x${was.height} -> ${b.width}x${b.height}`,
            );
          }
        });
      }
      return { moved, badKeys, lastValue: input.value };
    },
    { input: slider, epsilon: EPSILON, ...o },
  );

/** Presses `key` on the focused slider, expects `value`, and compares the boxes with `first`. */
async function pressOnSlider(
  page: Page,
  expect: ExpectStatic,
  slider: ReturnType<Page["getByRole"]>,
  o: {
    id: string;
    key: string;
    value: number;
    first: Box[];
    names: string[];
    moved: string[];
  },
): Promise<void> {
  await page.keyboard.press(o.key);
  await settle(page);
  expect(Number(await slider.inputValue()), `${o.id} after ${o.key}`).toBe(
    o.value,
  );
  compareBoxes(
    expect,
    o.first,
    await measured(page, o.names),
    `${o.id} key ${o.key}`,
    o.moved,
  );
}

/** Drags the slider's thumb to both ends and back to the middle, comparing at every stop. */
export async function dragSlider(
  page: Page,
  expect: ExpectStatic,
  slider: ReturnType<Page["getByRole"]>,
  o: { id: string; first: Box[]; names: string[]; moved: string[] },
): Promise<void> {
  const track = await slider.boundingBox();
  if (track === null) return;
  const y = track.y + track.height / 2;
  await page.mouse.move(track.x + 2, y);
  await page.mouse.down();
  for (const t of [0.25, 0.5, 0.75, 0.98, 0.5, 0.02]) {
    await page.mouse.move(track.x + track.width * t, y);
    await settle(page);
    compareBoxes(
      expect,
      o.first,
      await measured(page, o.names),
      `${o.id} drag ${t}`,
      o.moved,
    );
  }
  await page.mouse.up();
}

const SLIDER_WIDTHS = [300, 390, 1280, 1440];
const THEMES = ["light", "dark"] as const;

/** What `defineSliderHolds` needs to know about one tool with a preset menu and a slider. */
interface SliderHolds {
  /** The tool's title, for the `describe` name. */
  title: string;
  /** The tool's slug: its page is `/tools/<slug>/` and its widget is `data-widget="<slug>"`. */
  slug: string;
  /** The widget's `data-widget` name when it differs from the slug; default the slug. */
  widget?: string;
  /** The slider's accessible name. */
  slider: string;
  /** What one step of the slider is, for the messages: `day`, `year`. */
  noun: string;
  /** What the test's name says the boxes keep still through: `the day`, `the years`. */
  through: string;
  /** The boxes whose size must never change. */
  gates: string[];
  /** The preset ids to run. */
  presets: string[];
  /** Fewer boxes than this on a preset means the page did not draw. */
  minBoxes: number;
  /** How many `ArrowRight` presses the keyboard check makes after `Home`, before `End`. */
  arrows: number;
  /** The tool marks its widget `data-state="ready"` once wired, so the test waits for that first. */
  wiredMark?: boolean;
  /** A typed field the slider has an equal of: after the drag, each value is typed into it and the
   *  boxes are compared, including values the tool refuses. */
  typed?: { role: "spinbutton" | "textbox"; name: string; values: string[] };
  /** A check that runs once per page after the sweeps. */
  after?: (page: Page, width: number, expect: ExpectStatic) => Promise<void>;
  /** Each test's limit in ms; the default is 300 s. The sweep takes one frame per step, so a
   *  slider of thousands of steps needs longer. */
  timeout?: number;
  /** Presets whose sweep reaches a state no other sweep does; default every preset. Keys and
   *  drag still run for every preset. */
  sweeps?: readonly string[];
  /** The slider values a sweep visits, from the slider's ends; default every step. For a slider
   *  too long to step through, the values where the boxes' text can change width. */
  sweepAt?: (min: number, max: number) => number[];
}

/**
 * The hold test of a tool with a preset menu and a slider: for every preset, a sweep over the
 * whole slider, the real keys and a pointer drag there and back, at 300, 390, 1280 and 1440 px
 * and in both themes, then `expectPageFits`. The sweep is stepped from inside the page: one `evaluate` per preset sets
 * the slider's value, sends its bubbling `input` event, waits one frame and measures. The tests
 * run concurrently, each on its own page.
 */
export function defineSliderHolds(
  dist: string | null,
  engines: [string, BrowserType | string][],
  o: SliderHolds,
): void {
  const site = builtSite(dist);
  // The comparison line is a status region with no hook of its own.
  const widget = o.widget ?? o.slug;
  const measure = measureSource(
    widget,
    `
  const line = root.querySelector("[role='status']");
  if (line !== null) {
    const r = line.getBoundingClientRect();
    out.push({ key: "line", width: r.width, height: r.height });
  }`,
  );
  describe.concurrent.each(engines)(`${o.title} holds in %s`, (_name, type) => {
    const engine = engineBrowser(dist, type);

    async function sweep(
      expect: ExpectStatic,
      width: number,
      theme: (typeof THEMES)[number],
    ) {
      const page = await openPage(engine, site, `/tools/${o.slug}/`, {
        viewport: { width, height: 900 },
        colorScheme: theme,
      });
      if (page === undefined) return;
      try {
        const select = page.getByRole("combobox", {
          name: "Preset",
          exact: true,
        });
        await select.waitFor({ state: "visible" });
        if (o.wiredMark) await wired(page, widget);
        await entered(page);
        await installMeasure(page, measure);
        const slider = page.getByRole("slider", { name: o.slider });
        const handle =
          (await slider.elementHandle()) as ElementHandle<HTMLInputElement>;
        const moved: string[] = [];

        for (const id of o.presets) {
          await select.selectOption(id);
          await entered(page);
          await settle(page);
          // Read for each preset: a slider's ends can follow the preset (a day slider's end is the
          // year's length).
          const min = Number(await slider.getAttribute("min"));
          const max = Number(await slider.getAttribute("max"));
          const by = Number((await slider.getAttribute("step")) ?? 1) || 1;
          const first = await measured(page, o.gates);
          expect(first.length).toBeGreaterThan(o.minBoxes);

          if (o.sweeps === undefined || o.sweeps.includes(id)) {
            const swept = await sweepSlider(page, handle, {
              id,
              noun: o.noun,
              first,
              names: o.gates,
              min,
              max,
              at: o.sweepAt?.(min, max),
            });
            expect(
              swept.badKeys,
              `${id}: ${o.noun}s whose boxes differ`,
            ).toEqual([]);
            expect(swept.lastValue).toBe(String(max));
            moved.push(...swept.moved);
          }

          // The real keys still drive the same handler.
          await slider.focus();
          const keys: [string, number][] = [
            ["Home", min],
            ...Array.from({ length: o.arrows }, (_, i): [string, number] => [
              "ArrowRight",
              min + (i + 1) * by,
            ]),
            ["End", max],
          ];
          for (const [key, value] of keys) {
            await pressOnSlider(page, expect, slider, {
              id,
              key,
              value,
              first,
              names: o.gates,
              moved,
            });
          }

          // Pointer: drag to both ends and back to the middle.
          await dragSlider(page, expect, slider, {
            id,
            first,
            names: o.gates,
            moved,
          });

          for (const value of o.typed?.values ?? []) {
            const field = page.getByRole(o.typed!.role, {
              name: o.typed!.name,
            });
            await field.fill(value);
            await settle(page);
            compareBoxes(
              expect,
              first,
              await measured(page, o.gates),
              `${id} typed ${value}`,
              moved,
            );
          }
        }
        expect(moved).toEqual([]);
        await expectPageFits(page, expect);
        await o.after?.(page, width, expect);
      } finally {
        await page.close();
      }
    }

    for (const theme of THEMES) {
      it.for(SLIDER_WIDTHS)(
        `keeps every box through ${o.through} at %i px in ${theme}`,
        { timeout: o.timeout ?? 300_000 },
        (width, { expect }) => sweep(expect, width, theme),
      );
    }
  });
}

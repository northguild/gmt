/**
 * The holiday rules that run on a computed calendar, kept as plain data.
 *
 * The library's `computedFixed` and `computedCycle` rules hold functions, which a link, a chat
 * call or a WebMCP call cannot carry. The tools keep the calendar, its version, the month code and
 * day, or the cycle position, and this module builds the library's rule from them once that
 * calendar's module has loaded. It also prints the rule as the source a reader would write.
 *
 * No value import from gmt: each calendar loads on demand through `GMT_MODULES`.
 */
import type { HolidayRule } from "@northguild/gmt";
import {
  COMPUTED_CYCLES,
  computedCalendar,
  type Choice,
  type ComputedCalendar,
} from "~/data/computed-rule-calendars";
import { CRESCENT_EXAMPLES } from "~/data/crescent-examples";
import { GMT_MODULES } from "./gmt-modules";
import type {
  ComputedCycleRule,
  ComputedFixedRule,
  StoredRule,
} from "./holiday-codec";
import { literal } from "./literal";
import { WidgetLoadError } from "./widget-mount";

type ComputedRule = ComputedFixedRule | ComputedCycleRule;

export const isComputed = (rule: StoredRule): rule is ComputedRule =>
  rule.kind === "computedFixed" || rule.kind === "computedCycle";

/** The calendrical module a rule needs, or `null` when it needs none or names no calendar. */
function moduleOf(rule: StoredRule): string | null {
  if (rule.kind === "computedFixed") {
    return computedCalendar(rule.calendar) === undefined
      ? null
      : `calendrical/${rule.calendar}`;
  }
  if (rule.kind === "computedCycle") {
    return `calendrical/${COMPUTED_CYCLES[rule.cycle].module}`;
  }
  return null;
}

type LibraryModule = Record<string, unknown>;

/** The calendar modules loaded so far, by `GMT_MODULES` key. */
export type ComputedModules = ReadonlyMap<string, LibraryModule>;

/** The modules `rules` need that `loaded` does not hold. */
export function missingModules(
  rules: readonly StoredRule[],
  loaded: ComputedModules,
): string[] {
  const needed = rules
    .map(moduleOf)
    .filter((id): id is string => id !== null && !loaded.has(id));
  return [...new Set(needed)];
}

/** `loaded` with every calendar module `rules` need. */
export async function loadComputedModules(
  rules: readonly StoredRule[],
  loaded: ComputedModules = new Map(),
): Promise<ComputedModules> {
  try {
    const added = await Promise.all(
      missingModules(rules, loaded).map(
        async (id) =>
          [id, (await GMT_MODULES[id]!()) as LibraryModule] as const,
      ),
    );
    return new Map([...loaded, ...added]);
  } catch (cause) {
    throw new WidgetLoadError(cause);
  }
}

type Fn = (...args: unknown[]) => unknown;

function fnOf(module: LibraryModule, name: string): Fn {
  const fn = module[name];
  if (typeof fn !== "function") {
    throw new WidgetLoadError(new Error(`The library module has no ${name}.`));
  }
  return fn as Fn;
}

const MONTH_CODE = /^M\d{2}L?$/;

/** Whether the data names a calendar, everything that calendar needs, and a day it can have. */
function complete(
  rule: ComputedFixedRule,
  calendar: ComputedCalendar,
): boolean {
  const chosen = (
    choices: readonly Choice[] | undefined,
    value: string | undefined,
  ) => choices === undefined || choices.some((c) => c.value === value);
  return (
    chosen(calendar.version?.choices, rule.version) &&
    chosen(calendar.fortnights, rule.fortnight) &&
    MONTH_CODE.test(rule.monthCode) &&
    Number.isInteger(rule.day) &&
    (rule.day === -1 || (rule.day >= 1 && rule.day <= calendar.lastDays[0]!))
  );
}

/** The version argument the library takes: the value itself, or a crescent criterion. */
function versionArg(rule: ComputedFixedRule): unknown {
  return rule.calendar === "islamic-crescent"
    ? CRESCENT_EXAMPLES.find((e) => e.id === rule.version)!.criterion
    : rule.version;
}

/** The arguments of one `buildDateFrom…CalendarYear` call after the year. */
function buildArgs(
  rule: ComputedFixedRule,
  calendar: ComputedCalendar,
  day: number,
  repeatedDay?: "second" | "first",
): unknown[] {
  return [
    rule.monthCode,
    ...(calendar.fortnights === undefined ? [] : [rule.fortnight]),
    day,
    ...(calendar.version === undefined ? [] : [versionArg(rule)]),
    ...(repeatedDay === undefined ? [] : [{ repeatedDay }]),
  ];
}

/** The calls that find the rule's day, in the order to try them: one, unless it is the last day. */
function attempts(
  rule: ComputedFixedRule,
  calendar: ComputedCalendar,
): unknown[][] {
  if (rule.day !== -1) return [buildArgs(rule, calendar, rule.day)];
  return calendar.lastDays.flatMap((day) =>
    calendar.repeats
      ? [
          buildArgs(rule, calendar, day, "second"),
          buildArgs(rule, calendar, day, "first"),
        ]
      : [buildArgs(rule, calendar, day)],
  );
}

/**
 * The rule the library takes for stored data. A computed rule that is half filled in, or whose
 * module is not in `loaded`, comes back without its functions, which `isValidHolidayRule`
 * refuses.
 */
export function libraryRule(
  rule: StoredRule,
  loaded: ComputedModules,
): HolidayRule {
  if (!isComputed(rule)) return rule as HolidayRule;
  const id = moduleOf(rule);
  const module = id === null ? undefined : loaded.get(id);
  const refused = { name: rule.name, kind: rule.kind } as HolidayRule;
  if (module === undefined) return refused;
  const observed =
    rule.observed === undefined ? {} : { observed: rule.observed };
  if (rule.kind === "computedCycle") {
    if (!onCycle(rule)) return refused;
    const next = fnOf(module, COMPUTED_CYCLES[rule.cycle].fn);
    const position = positionOf(rule);
    return {
      name: rule.name,
      kind: "computedCycle",
      nextDate: (onOrAfter) => next(position, onOrAfter) as string,
      ...observed,
    };
  }
  const calendar = computedCalendar(rule.calendar)!;
  if (!complete(rule, calendar)) return refused;
  const convert = fnOf(module, `convertDateTo${calendar.fn}Calendar`);
  const build = fnOf(module, `buildDateFrom${calendar.fn}CalendarYear`);
  const version = calendar.version === undefined ? [] : [versionArg(rule)];
  const tries = attempts(rule, calendar);
  return {
    name: rule.name,
    kind: "computedFixed",
    convertDate: (iso) => convert(iso, ...version) as { year: number } | null,
    buildDate: (year) => {
      for (const args of tries) {
        const date = build(year, ...args) as string;
        if (date !== "") return date;
      }
      return "";
    },
    ...observed,
  };
}

/** Whether a cycle position is one the cycle has: 30 weeks of 7 days, or 7 days by 5. */
function onCycle(rule: ComputedCycleRule): boolean {
  const within = (value: number, last: number) =>
    Number.isInteger(value) && value >= 1 && value <= last;
  return (
    within(rule.dayOfWeek, 7) &&
    (rule.cycle === "balinese-pawukon"
      ? within(rule.wuku, 30)
      : within(rule.pasaran, 5))
  );
}

function positionOf(rule: ComputedCycleRule): Record<string, number> {
  return rule.cycle === "balinese-pawukon"
    ? { wuku: rule.wuku, dayOfWeek: rule.dayOfWeek }
    : { dayOfWeek: rule.dayOfWeek, pasaran: rule.pasaran };
}

const call = (name: string, args: readonly unknown[]): string =>
  `${name}(${args.join(", ")})`;

/** A computed rule as the source a reader would write, its functions included. */
export function computedSource(rule: ComputedRule): string {
  const head = `{ name: ${literal(rule.name)}, kind: ${literal(rule.kind)},`;
  const observed =
    rule.observed === undefined
      ? ""
      : `,\n      observed: ${literal(rule.observed)}`;
  if (rule.kind === "computedCycle") {
    const next = call(COMPUTED_CYCLES[rule.cycle].fn, [
      literal(positionOf(rule)),
      "from",
    ]);
    return `${head}\n      nextDate: (from) => ${next}${observed} }`;
  }
  const calendar = computedCalendar(rule.calendar);
  // Nothing to print the functions from: the data is shown as it stands.
  if (calendar === undefined || !complete(rule, calendar)) return literal(rule);
  const to = `convertDateTo${calendar.fn}Calendar`;
  const convert =
    calendar.version === undefined
      ? to
      : `(iso) => ${call(to, ["iso", literal(versionArg(rule))])}`;
  const calls = attempts(rule, calendar).map((args) =>
    call(`buildDateFrom${calendar.fn}CalendarYear`, [
      "year",
      ...args.map((a) => literal(a)),
    ]),
  );
  const build =
    calls.length === 1 ? calls[0]! : `\n        ${calls.join(" ||\n        ")}`;
  return `${head}\n      convertDate: ${convert},\n      buildDate: (year) => ${build}${observed} }`;
}

/** Any rule as source. */
export const ruleSource = (rule: StoredRule): string =>
  isComputed(rule) ? computedSource(rule) : literal(rule);

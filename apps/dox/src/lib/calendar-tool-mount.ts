/**
 * The mount every calendar tool shares. Kept apart from `calendar-lib` because it
 * pulls in the widget elements, which the WebMCP tools (they import `calendar-lib`) must not.
 */
import { wireDisclosure } from "~/widgets/builders";
import { defineElements } from "~/widgets/define";
import { wireLanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { findWidget } from "~/widgets/root";
import { onceDestroy, type MountFn } from "./widget-mount";
import { createSlicer } from "./yield-to-main";

/** A controller that the mount's `signal` aborts too; the one before it is aborted. */
export function nextController(
  signal: AbortSignal,
  before: AbortController | null,
): AbortController {
  before?.abort();
  const next = new AbortController();
  signal.addEventListener("abort", () => next.abort(), {
    once: true,
    signal: next.signal,
  });
  return next;
}

/**
 * A reading in slices: a newer one stops the one before, and the widget says it is scanning until
 * the newest has drawn. `start` draws what shows meanwhile; `read` answers `null` once stopped.
 */
export function latestScan<T>(
  widgetEl: HTMLElement,
  signal: AbortSignal,
  o: {
    start(): void;
    read(
      stop: AbortSignal,
      slicer: ReturnType<typeof createSlicer>,
    ): Promise<T | null>;
    draw(reading: T): void;
  },
): () => Promise<void> {
  let scan: AbortController | null = null;
  return async () => {
    scan = nextController(signal, scan);
    widgetEl.dataset["state"] = "scanning";
    widgetEl.setAttribute("aria-busy", "true");
    o.start();
    const reading = await o.read(scan.signal, createSlicer());
    if (reading === null) return;
    o.draw(reading);
    widgetEl.setAttribute("aria-busy", "false");
    widgetEl.dataset["state"] = "ready";
  };
}

/** What a calendar tool's wiring hands the mount: the state it reads and the state it takes. */
export interface CalendarToolController<State> {
  readState(): State;
  apply(state: State): void;
}

/** Wires the disclosure that holds a calendar tool's calls. */
export function wireCalls(widgetEl: HTMLElement, signal: AbortSignal): void {
  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });
}

/** Wires what a calendar tool draws its answers into: its calls disclosure and its paged chart. */
export function wireResults(
  widgetEl: HTMLElement,
  chart: HTMLElement,
  signal: AbortSignal,
): void {
  wireCalls(widgetEl, signal);
  wireLanesPager(chart, signal);
}

/** Applies the state of the preset the reader picks. */
export function wirePresetChange<State>(
  widgetEl: HTMLElement,
  presetEl: HTMLElement & { value: string },
  stateOf: (value: string) => State | undefined,
  apply: (state: State) => void,
  signal: AbortSignal,
): void {
  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target !== presetEl) return;
      const next = stateOf(presetEl.value);
      if (next !== undefined) apply(next);
    },
    { signal },
  );
}

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const isControl = (t: EventTarget | null): t is Control =>
  t instanceof HTMLInputElement ||
  t instanceof HTMLSelectElement ||
  t instanceof HTMLTextAreaElement;

const isToggle = (c: Control): c is HTMLInputElement =>
  c instanceof HTMLInputElement &&
  (c.type === "checkbox" || c.type === "radio");

/** The option a select shows when the page is rendered: the one marked `selected`, else the first. */
const defaultIndex = (c: HTMLSelectElement): number =>
  Math.max(
    0,
    [...c.options].findIndex((o) => o.defaultSelected),
  );

/**
 * What an input or a text area holds as rendered. A date control blanks a default it refuses
 * (year 0, 30 February), and that blank is not the reader clearing the field. The copy keeps the
 * type and the limits that decide it.
 */
function servedValue(c: HTMLInputElement | HTMLTextAreaElement): string {
  const served = c.cloneNode(true) as typeof c;
  served.value = c.defaultValue;
  return served.value;
}

/** Whether the reader has changed the control from what the server rendered. */
function changed(c: Control): boolean {
  if (c instanceof HTMLSelectElement) {
    return c.selectedIndex !== defaultIndex(c);
  }
  if (isToggle(c)) return c.checked && !c.defaultChecked;
  return c.value !== servedValue(c);
}

/** A function that puts the control back to what it holds now. */
function restorer(c: Control): () => void {
  if (c instanceof HTMLSelectElement) {
    const index = c.selectedIndex;
    return () => void (c.selectedIndex = index);
  }
  if (isToggle(c)) {
    const checked = c.checked;
    return () => void (c.checked = checked);
  }
  const value = c.value;
  return () => void (c.value = value);
}

/**
 * Keeps what the reader does to the controls before the mount is wired: in the window before the
 * page script runs (read at the start, against the server's defaults) and while the library
 * loads (heard as events). The server-rendered controls work before `setup` wires them, but
 * `setup` draws the first preset over them, so without this a preset or a year chosen then snaps
 * back. `replay` puts each touched control back, in the order of first touch, and sends its
 * `input` and `change` events again, now that the widget's handlers listen.
 */
function holdEarlyInput(root: HTMLElement, signal: AbortSignal) {
  const held = new Map<Control, () => void>();
  const keep = (c: Control): void => {
    held.delete(c);
    held.set(c, restorer(c));
  };
  root
    .querySelectorAll<Control>("input, select, textarea")
    .forEach((c) => changed(c) && keep(c));
  const record = (e: Event): void => {
    if (isControl(e.target) && !(isToggle(e.target) && !e.target.checked)) {
      keep(e.target);
    }
  };
  // In the capture phase: a kit element stops the native event and sends its own from the host.
  const listen = { capture: true, signal };
  root.addEventListener("input", record, listen);
  root.addEventListener("change", record, listen);
  return () => {
    root.removeEventListener("input", record, true);
    root.removeEventListener("change", record, true);
    for (const [control, restore] of held) {
      restore();
      for (const type of ["input", "change"]) {
        control.dispatchEvent(new Event(type, { bubbles: true }));
      }
    }
  };
}

/**
 * The mount every calendar tool shares: load the library (a failure is loud, never an inert
 * widget), wire the markup, seed it from the arguments, and hand back the state the permalink
 * writes. A tool supplies only what is its own.
 */
export function calendarToolMount<Args, State, Lib>(tool: {
  /** The widget's slug, the `data-widget` it is marked ready on. */
  widget: string;
  /** Loads the library functions the tool calls; a failure is a `WidgetLoadError`. */
  load(): Promise<Lib>;
  isSeeded(args: Args): boolean;
  readArgs(args: Args): State;
  permalinkOf(state: State): Record<string, unknown>;
  setup(
    root: HTMLElement,
    lib: Lib,
    signal: AbortSignal,
  ): CalendarToolController<State>;
}): MountFn<Args> {
  return async (root, args, signal) => {
    defineElements();
    const replay = holdEarlyInput(root, signal);
    const lib = await tool.load();
    if (signal.aborted) return onceDestroy(() => {});
    const controller = tool.setup(root, lib, signal);
    if (tool.isSeeded(args)) controller.apply(tool.readArgs(args));
    replay();
    // The ready signal for the browser checks: the controls are wired and hold the reader's input.
    // A tool that keeps working after setup (a scan) sets `scanning` itself and marks `ready` at its end.
    const { el } = findWidget(root, tool.widget);
    if (el.dataset["state"] !== "scanning") el.dataset["state"] = "ready";
    return onceDestroy(
      () => {},
      () => tool.permalinkOf(controller.readState()),
    );
  };
}

/**
 * `calendarToolMount` for a family of tools: each binds one `config`, and the family's `setup`
 * reads it.
 */
export function boundToolMount<
  Args,
  State,
  Lib,
  Config extends {
    widget: string;
    tool: {
      isSeeded(args: Args): boolean;
      readArgs(args: Args): State;
      permalinkOf(state: State): Record<string, unknown>;
    };
  },
>(
  config: Config & { load(): Promise<Lib> },
  setup: (
    config: Config,
    root: HTMLElement,
    lib: Lib,
    signal: AbortSignal,
  ) => CalendarToolController<State>,
): MountFn<Args> {
  return calendarToolMount({
    widget: config.widget,
    load: config.load,
    isSeeded: config.tool.isSeeded,
    readArgs: config.tool.readArgs,
    permalinkOf: config.tool.permalinkOf,
    setup: (root, lib: Lib, signal) => setup(config, root, lib, signal),
  });
}

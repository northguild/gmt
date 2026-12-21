/**
 * The library a Baháʼí tool calls: the calendrical adapters and the plain functions, plus the two
 * holy-day functions of the Baháʼí module. Shared by every tool that places a Baháʼí holy day, so
 * the module is loaded and its names are checked in one place. A module that fails to load, or a
 * name it no longer exports, becomes a `WidgetLoadError` rather than a dead control.
 */
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import { GMT_MODULES } from "./gmt-modules";
import { pickTyped } from "./gmt-pick";
import { WidgetLoadError } from "./widget-mount";

type BahaiModule = typeof import("@northguild/gmt/calendrical/bahai");

export type BahaiLib = CalendricalLib &
  Pick<BahaiModule, "birthOfTheBab" | "birthOfBahaullah">;

export async function loadBahaiLib(): Promise<BahaiLib> {
  try {
    const [calendrical, bahai] = await Promise.all([
      loadCalendricalLib(),
      GMT_MODULES["calendrical/bahai"](),
    ]);
    return {
      ...calendrical,
      ...pickTyped<BahaiModule, "birthOfTheBab" | "birthOfBahaullah">(bahai, [
        "birthOfTheBab",
        "birthOfBahaullah",
      ]),
    };
  } catch (cause) {
    // `loadCalendricalLib` already wrapped its own failure; do not wrap it twice.
    throw cause instanceof WidgetLoadError ? cause : new WidgetLoadError(cause);
  }
}

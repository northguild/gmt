import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { nativeTemporal } from "./native-temporal";

const fake = { PlainDate: { from: () => ({ withCalendar: () => ({}) }) } };

describe("nativeTemporal", () => {
  it("returns the host's Temporal when it has PlainDate.from", () => {
    expect(nativeTemporal({ Temporal: fake })).toBe(fake);
  });

  it("returns null for a host with no Temporal", () => {
    expect(nativeTemporal({})).toBeNull();
  });

  it("returns null for a Temporal that cannot read a date", () => {
    expect(nativeTemporal({ Temporal: {} })).toBeNull();
    expect(nativeTemporal({ Temporal: null })).toBeNull();
    expect(nativeTemporal({ Temporal: "x" })).toBeNull();
  });

  it("reads the real global by default", () => {
    const real = (globalThis as { Temporal?: unknown }).Temporal;
    expect(nativeTemporal() === null).toBe(real === undefined);
  });

  it("has no importer of the polyfill's global in the site", () => {
    const root = join(import.meta.dirname, "..");
    const files: string[] = [];
    const walk = (dir: string): void => {
      for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (name === "generated") continue;
        if (statSync(path).isDirectory()) walk(path);
        else if (/\.(ts|tsx|astro)$/.test(name)) files.push(path);
      }
    };
    walk(root);
    const needle = ["temporal-polyfill", "global"].join("/");
    const polyfillGlobal = files.filter((f) =>
      readFileSync(f, "utf8").includes(needle),
    );
    expect(polyfillGlobal).toEqual([]);
  });
});

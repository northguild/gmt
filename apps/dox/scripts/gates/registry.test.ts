import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { distDirOrSkip } from "../dist-dir";
import { GATES, inputIndex, SAMPLE, scriptIndex } from "./registry.mjs";

const SCRIPTS = path.resolve(import.meta.dirname, "..");
const DOX = path.resolve(SCRIPTS, "..");

describe("the gate registry", () => {
  it("has unique ids and a script that exists", () => {
    const ids = GATES.map((g) => g.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const gate of GATES) {
      expect(existsSync(path.join(SCRIPTS, gate.script)), gate.script).toBe(
        true,
      );
    }
  });

  // The gate set is closed (`context/dox/built/tier-2-gates.md`): adding a gate takes the owner's
  // word, so a fourth entry fails here until that decision edits this list.
  it("holds exactly the three kept gates", () => {
    expect(GATES.map((g) => g.id).sort()).toEqual([
      "a11y-axe",
      "data-credits-check",
      "rendered-links",
    ]);
  });

  it("maps every script file to its gate", () => {
    expect(scriptIndex()["a11y-axe.mjs"]).toBe("a11y-axe");
    expect(Object.keys(scriptIndex())).toHaveLength(GATES.length);
    // Every data file a gate reads names a gate that exists.
    for (const gate of Object.values(inputIndex())) {
      expect(GATES.map((g) => g.id)).toContain(gate);
    }
  });

  it("lists sample pages that exist in a built dist", () => {
    const dist = distDirOrSkip();
    if (!dist) return;
    for (const page of SAMPLE) {
      expect(existsSync(path.join(dist, "gmt", page, "index.html")), page).toBe(
        true,
      );
    }
  });
});

// `rendered-links` lists the built pages that hold a widget, so without `dist` it exits 2 before it
// reads a flag: its list fails, and its unknown-page case passes for the wrong reason.
const LISTS_FROM_DIST = new Set(["rendered-links"]);

// Each gate answers the page contract without a browser: a JSON list of site paths, and an unknown
// page is a usage error (exit 2), so a typo never passes as an empty run.
describe.each(GATES.filter((g) => g.pages !== "dist"))(
  "the page contract of $id",
  (gate) => {
    const run = (...args: string[]) =>
      spawnSync(process.execPath, [path.join(SCRIPTS, gate.script), ...args], {
        cwd: DOX,
        encoding: "utf8",
        env: { ...process.env, GATE_REPORT: "" },
      });
    const unbuilt = () => LISTS_FROM_DIST.has(gate.id) && !distDirOrSkip();

    it("answers --list-pages with a non-empty array of site paths", () => {
      if (unbuilt()) return;
      const r = run("--list-pages");
      expect(r.status).toBe(0);
      const pages: string[] = JSON.parse(r.stdout);
      expect(pages.length).toBeGreaterThan(0);
      for (const p of pages) expect(p).toMatch(/^\/(?:[^/]+\/)*$/);
      expect(new Set(pages).size).toBe(pages.length);
    });

    it("rejects an unknown --pages path with exit 2", () => {
      if (unbuilt()) return;
      const r = run("--pages", "/no/such/page/");
      expect(r.status).toBe(2);
    });
  },
);

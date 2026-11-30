import { spawnSync } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { shardOf } from "./contract.mjs";

const PAGES = Array.from({ length: 23 }, (_, i) => `/page-${23 - i}/`);

describe("shardOf", () => {
  it("covers the sorted list exactly once across four shards", () => {
    const shards = [1, 2, 3, 4].map((i) => shardOf(PAGES, { i, n: 4 }));
    expect(shards.flat().sort()).toEqual([...PAGES].sort());
    expect(new Set(shards.flat()).size).toBe(PAGES.length);
  });

  it("returns the whole sorted list for 1/1 and for no shard", () => {
    expect(shardOf(PAGES, { i: 1, n: 1 })).toEqual([...PAGES].sort());
    expect(shardOf(PAGES, null)).toEqual([...PAGES].sort());
  });

  it("deals the sorted list round-robin, so a shard's order is stable", () => {
    const sorted = [...PAGES].sort();
    expect(shardOf(PAGES, { i: 2, n: 4 })).toEqual(
      sorted.filter((_, idx) => idx % 4 === 1),
    );
    expect(shardOf([...PAGES].reverse(), { i: 2, n: 4 })).toEqual(
      shardOf(PAGES, { i: 2, n: 4 }),
    );
  });

  it("starts the round-robin at the offset, so one-page gates land on different shards", () => {
    const one = ["/only/"];
    const landed = [0, 1, 2, 3, 4].map((offset) =>
      [1, 2, 3, 4].find((i) => shardOf(one, { i, n: 4 }, offset).length),
    );
    expect(landed).toEqual([1, 2, 3, 4, 1]);
  });

  it("still covers the list exactly once with an offset", () => {
    const shards = [1, 2, 3, 4].map((i) => shardOf(PAGES, { i, n: 4 }, 7));
    expect(shards.flat().sort()).toEqual([...PAGES].sort());
    expect(new Set(shards.flat()).size).toBe(PAGES.length);
  });

  it("does not change the list it is given", () => {
    const copy = [...PAGES];
    shardOf(PAGES, { i: 3, n: 4 });
    expect(PAGES).toEqual(copy);
  });
});

// The runner reads a page list through a pipe, and a pipe on macOS takes stdout asynchronously, so
// a list printed just before `process.exit` was cut at 64 KiB.
describe("applyPageContract through a pipe", () => {
  const CONTRACT = pathToFileURL(
    path.join(import.meta.dirname, "contract.mjs"),
  ).href;
  const PAGES_LONG = Array.from({ length: 20_000 }, (_, i) => `/page-${i}/`);
  // The child builds the same list: Linux caps one argument at 128 KiB, so the list cannot be
  // passed in the script.
  const run = (flag: string) =>
    spawnSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `const { applyPageContract } = await import(${JSON.stringify(CONTRACT)});
        const pages = Array.from({ length: 20_000 }, (_, i) => \`/page-\${i}/\`);
        await applyPageContract({ gate: "long", pages, argv: [${JSON.stringify(flag)}] });
        console.log("ran on");`,
      ],
      { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 },
    );

  it("prints a list far over 64 KiB whole, then exits before the script runs on", () => {
    const r = run("--list-pages");
    expect(r.error).toBeUndefined();
    expect(r.status).toBe(0);
    expect(r.stdout.length).toBeGreaterThan(4 * 65_536);
    expect(JSON.parse(r.stdout)).toEqual(PAGES_LONG);
  });
});

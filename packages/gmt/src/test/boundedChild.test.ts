import {
  BOUNDED_CHILD_TEST_TIMEOUT_MS,
  resolveHook,
  runInBoundedChild,
} from "./boundedChild";

const SWAP_ENTRY = "temporal-polyfill/full/implementation";
// Printed by `fixtures/swapEntryFixture.ts` when a child loads it.
const FIXTURE_MARKER = "swap-entry-fixture-loaded";
const FIXTURE_URL = new URL("./fixtures/swapEntryFixture.ts", import.meta.url)
  .href;

// The line of the hook's source that names each target. On Bun the hook is a plugin with one target.
const targetLines = (shim: string, swap: string): string[] =>
  process.versions.bun === undefined
    ? [`const NATIVE_SHIM = ${shim};`, `const SWAP_ENTRY = ${swap};`]
    : [`const TARGET = ${shim === "null" ? swap : shim};`];

describe("resolveHook", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("maps nothing when neither implementation variable is set", () => {
    vi.stubEnv("GMT_NATIVE_TEMPORAL", "");
    vi.stubEnv("GMT_SWAP_ENTRY", "");
    const source = resolveHook();
    for (const line of targetLines("null", "null")) {
      expect(source).toContain(line);
    }
  });

  it("maps the polyfill specifier to the native shim when GMT_NATIVE_TEMPORAL is 1", () => {
    vi.stubEnv("GMT_NATIVE_TEMPORAL", "1");
    vi.stubEnv("GMT_SWAP_ENTRY", "");
    const source = resolveHook();
    const shim = JSON.stringify(
      new URL("./nativeTemporal.ts", import.meta.url).href,
    );
    for (const line of targetLines(shim, "null")) {
      expect(source).toContain(line);
    }
  });

  it("maps the polyfill specifier to the swap entry when GMT_SWAP_ENTRY is set", () => {
    vi.stubEnv("GMT_NATIVE_TEMPORAL", "");
    vi.stubEnv("GMT_SWAP_ENTRY", FIXTURE_URL);
    const source = resolveHook();
    for (const line of targetLines("null", `"${FIXTURE_URL}"`)) {
      expect(source).toContain(line);
    }
  });

  it("throws on Bun when GMT_SWAP_ENTRY is not a file: URL", () => {
    vi.stubEnv("GMT_NATIVE_TEMPORAL", "");
    vi.stubEnv("GMT_SWAP_ENTRY", SWAP_ENTRY);
    const onNode = process.versions.bun === undefined;
    if (onNode) {
      Object.defineProperty(process.versions, "bun", {
        value: "1.0.0",
        configurable: true,
      });
    }
    try {
      expect(() => resolveHook()).toThrow(
        `GMT_SWAP_ENTRY must be a file: URL on Bun, not "${SWAP_ENTRY}"`,
      );
    } finally {
      if (onNode) Reflect.deleteProperty(process.versions, "bun");
    }
  });

  it("throws, naming both variables, when both are set", () => {
    vi.stubEnv("GMT_NATIVE_TEMPORAL", "1");
    vi.stubEnv("GMT_SWAP_ENTRY", SWAP_ENTRY);
    expect(() => resolveHook()).toThrow(/GMT_NATIVE_TEMPORAL.*GMT_SWAP_ENTRY/);
  });
});

describe("resolveHook on the runtime that runs the suite", () => {
  it("registers a Bun plugin on Bun and a module hook on Node", () => {
    const onBun = process.versions.bun !== undefined;
    const source = resolveHook();
    expect(source.includes('import { plugin } from "bun";')).toBe(onBun);
    expect(source.includes("registerHooks({")).toBe(!onBun);
  });
});

describe(
  "runInBoundedChild on the swap leg",
  { timeout: BOUNDED_CHILD_TEST_TIMEOUT_MS },
  () => {
    afterEach(() => {
      vi.unstubAllEnvs();
    });

    const EXPRESSION = 'gmt.addDate("2024-01-15", { days: 1 })';

    it("loads the module GMT_SWAP_ENTRY names in place of the polyfill", async () => {
      vi.stubEnv("GMT_NATIVE_TEMPORAL", "");
      vi.stubEnv("GMT_SWAP_ENTRY", FIXTURE_URL);
      const run = await runInBoundedChild([EXPRESSION]);
      expect(run.calls.map((call) => call.value)).toContain(FIXTURE_MARKER);
    });

    it("loads the real polyfill when GMT_SWAP_ENTRY is empty", async () => {
      vi.stubEnv("GMT_NATIVE_TEMPORAL", "");
      vi.stubEnv("GMT_SWAP_ENTRY", "");
      const run = await runInBoundedChild([EXPRESSION]);
      expect(run.calls.map((call) => call.value)).toEqual(["2024-01-16"]);
    });
  },
);

// Vitest's default 5 s timeout is shorter than the child's 20 s bound, so a slow child failed the
// test as a Vitest timeout, and only on a loaded machine. The guard makes the omission fail every run.
describe("runInBoundedChild in a test with the default timeout", () => {
  it("refuses to start the child and names the timeout to set", async () => {
    await expect(
      runInBoundedChild(['gmt.addDate("2024-01-15", { days: 1 })']),
    ).rejects.toThrow(
      "the test's 5000 ms timeout is shorter than the child's 20000 ms bound plus 10000 ms to start it",
    );
  });

  it("starts a child whose own bound fits inside the test's timeout", async () => {
    const run = await runInBoundedChild(
      ['gmt.addDate("2024-01-15", { days: 1 })'],
      { timeoutMs: 2_000 },
    );
    expect(run.calls.map((call) => call.value)).toEqual(["2024-01-16"]);
  }, 12_000);
});

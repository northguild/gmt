import { runtimeIcuVersion, runtimeTzVersion } from "./runtime-tz";

afterEach(() => {
  vi.unstubAllGlobals();
});

const stubVersions = (versions: Record<string, string>): void => {
  vi.stubGlobal("process", { ...process, versions });
};

describe("runtime versions", () => {
  it("reads what the runtime reports", () => {
    stubVersions({ tz: "2099z", icu: "99.1" });
    expect(runtimeTzVersion()).toBe("2099z");
    expect(runtimeIcuVersion()).toBe("99.1");
  });

  it("names the real runtime's data", () => {
    expect(runtimeTzVersion()).toMatch(/^\d{4}[a-z]$/);
    expect(runtimeIcuVersion()).toMatch(/^\d+(\.\d+)*$/);
  });

  it("throws when the runtime names no tz version", () => {
    stubVersions({ icu: "99.1" });
    expect(() => runtimeTzVersion()).toThrow(/tz/);
  });

  it("throws when the runtime names no ICU version", () => {
    stubVersions({ tz: "2099z" });
    expect(() => runtimeIcuVersion()).toThrow(/icu/);
  });
});

import { sampleRuns } from "./sample-runs";

const sample = (at: number, key: string) => ({ at, key, text: `t${key}` });

describe("sampleRuns", () => {
  it("gives no runs for no samples", () => {
    expect(sampleRuns([])).toEqual([]);
  });

  it("joins samples that share a key into one run", () => {
    expect(
      sampleRuns([sample(1, "a"), sample(2, "a"), sample(3, "a")]),
    ).toEqual([{ from: 1, to: 3, key: "a", text: "ta" }]);
  });

  it("starts a new run each time the key changes, and joins a key that returns only when adjacent", () => {
    expect(
      sampleRuns([sample(1, "a"), sample(2, "b"), sample(3, "a")]).map((r) => [
        r.from,
        r.to,
        r.key,
      ]),
    ).toEqual([
      [1, 1, "a"],
      [2, 2, "b"],
      [3, 3, "a"],
    ]);
  });

  it("treats an empty key as a key of its own and keeps input order", () => {
    expect(
      sampleRuns([sample(5, ""), sample(4, ""), sample(3, "x")]).map((r) => [
        r.from,
        r.to,
        r.key,
      ]),
    ).toEqual([
      [5, 4, ""],
      [3, 3, "x"],
    ]);
  });
});

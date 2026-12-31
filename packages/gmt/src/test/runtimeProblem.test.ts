import { runtimeProblem } from "./runtimeProblem";

describe("runtimeProblem", () => {
  it.each`
    label                               | expected     | versions
    ${"no runtime asked, on Node"}      | ${undefined} | ${{ node: "26.15.1" }}
    ${"an empty runtime name, on Node"} | ${""}        | ${{ node: "26.15.1" }}
    ${"bun asked, on Bun"}              | ${"bun"}     | ${{ node: "26.12.1", bun: "1.5.0" }}
  `("$label → null", ({ expected, versions }) => {
    expect(runtimeProblem(expected, versions)).toBeNull();
  });

  it("bun asked, on Node → a sentence that names bun and the Node version", () => {
    expect(runtimeProblem("bun", { node: "26.15.1" })).toBe(
      "this worker is not on bun: it is Node 26.15.1",
    );
  });
});

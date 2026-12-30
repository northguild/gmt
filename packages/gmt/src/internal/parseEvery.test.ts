import { parseEvery } from "./parseEvery";

const digit = (entry: unknown) => (typeof entry === "number" ? entry : null);

/* oxlint-disable unicorn/no-new-array -- the holes are the point of these rows */
describe("parseEvery", () => {
  it.each`
    list                                           | expected  | label
    ${[]}                                          | ${[]}     | ${"an empty list"}
    ${[1, 2]}                                      | ${[1, 2]} | ${"every entry accepted"}
    ${[1, "2"]}                                    | ${null}   | ${"one entry refused"}
    ${[1, undefined]}                              | ${null}   | ${"an explicit undefined"}
    ${Object.assign(new Array(3), { 0: 1, 2: 2 })} | ${null}   | ${"a hole"}
    ${new Array(2 ** 32 - 1)}                      | ${null}   | ${"2**32 - 1 holes"}
  `("answers $expected for '$label'", ({ list, expected }) => {
    expect(parseEvery<unknown, number>(list, digit)).toEqual(expected);
  });
});

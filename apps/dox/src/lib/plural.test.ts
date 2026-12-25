import { plural } from "./plural";

describe("plural", () => {
  it("pluralises", () => {
    expect(plural(1, "zone")).toBe("1 zone");
    expect(plural(2, "zone")).toBe("2 zones");
    expect(plural(1, "city", "cities")).toBe("1 city");
    expect(plural(0, "city", "cities")).toBe("0 cities");
  });
});

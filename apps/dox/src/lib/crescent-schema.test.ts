import { z } from "zod";
import { CRESCENT_FIELDS } from "./crescent-fields";
import { crescentShape } from "./dox-tool-schemas";

const input = z.object(crescentShape);

describe("crescentShape", () => {
  it("has the example and one key for every criterion field", () => {
    expect(Object.keys(crescentShape)).toEqual(["example", ...CRESCENT_FIELDS]);
  });

  it("takes text as typed, all of it optional", () => {
    expect(input.parse({})).toEqual({});
    const typed = { altitude: " 91 ", zone: "Mars/Base", latitude: "" };
    expect(input.parse(typed)).toEqual(typed);
    expect(input.safeParse({ altitude: 3 }).success).toBe(false);
  });

  it("tells the model to supply nothing the reader did not name", () => {
    for (const schema of Object.values(crescentShape)) {
      expect(schema.description).toMatch(
        /Never supply one the reader did not name\.$/,
      );
    }
  });
});

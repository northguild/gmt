import { CRESCENT_EXAMPLES } from "~/data/crescent-examples";
import {
  CRESCENT_FIELDS,
  fieldsOf,
  fieldText,
  type CrescentState,
} from "./crescent-fields";
import {
  changedKeys,
  criterionArgs,
  criterionFrom,
  criterionKeys,
  exampleOf,
  isOwnCriterion,
} from "./crescent-state";

const SINGLE = CRESCENT_EXAMPLES[0]!;
const GLOBAL = CRESCENT_EXAMPLES[1]!;
const LISTED = CRESCENT_EXAMPLES[3]!;

const read = (state: CrescentState) => {
  const result = criterionFrom(state);
  if (result.kind !== "criterion") throw new Error(result.kind);
  return result.criterion;
};

/** What a link holds of a state, as text and back. */
const throughLink = (state: CrescentState): CrescentState =>
  JSON.parse(JSON.stringify(changedKeys(state))) as CrescentState;

describe("criterionFrom", () => {
  it("is the example's own criterion when nothing changed", () => {
    expect(read({})).toEqual(SINGLE.criterion);
    expect(read({ example: "nowhere" })).toEqual(SINGLE.criterion);
    for (const { id, criterion } of CRESCENT_EXAMPLES) {
      expect(read({ example: id })).toEqual(criterion);
    }
  });

  it("puts each changed key over the example", () => {
    expect(
      read({ altitude: "5", elongationFrame: "geocentric", zone: "UTC" }),
    ).toMatchObject({
      minimumAltitude: 5,
      elongationFrame: "geocentric",
      timeZone: "UTC",
    });
  });

  it("judges no value: the library does", () => {
    expect(
      read({ altitude: "91", altitudeFrame: "sideways", zone: "Mars/Base" }),
    ).toMatchObject({
      minimumAltitude: 91,
      altitudeFrame: "sideways",
      timeZone: "Mars/Base",
    });
  });

  it("says which field is blank or not a number", () => {
    expect(criterionFrom({ altitude: "" })).toEqual({
      kind: "fault",
      problem: { field: "altitude", code: "blank" },
    });
    expect(criterionFrom({ zone: "" })).toEqual({
      kind: "fault",
      problem: { field: "zone", code: "blank" },
    });
    expect(criterionFrom({ elongation: "6,4" })).toEqual({
      kind: "fault",
      problem: { field: "elongation", code: "not-a-number" },
    });
  });

  it("replaces a place list with one typed place, and needs both coordinates", () => {
    const state = { example: LISTED.id, latitude: "1", longitude: "99" };
    expect(read(state)).toMatchObject({
      places: [{ latitude: 1, longitude: 99 }],
    });
    expect(criterionFrom({ example: LISTED.id, latitude: "1" })).toEqual({
      kind: "fault",
      problem: { field: "longitude", code: "blank" },
    });
    expect(read({ example: LISTED.id, latitude: "", longitude: "" })).toEqual(
      LISTED.criterion,
    );
  });

  it("keeps a single place's other coordinate", () => {
    expect(read({ latitude: "10" })).toMatchObject({
      places: [{ latitude: 10, longitude: 101.69 }],
    });
  });

  it("ignores a place, zone or elongation frame for a global example", () => {
    expect(
      read({
        example: GLOBAL.id,
        latitude: "1",
        zone: "",
        elongationFrame: "geocentric",
      }),
    ).toEqual(GLOBAL.criterion);
  });
});

describe("changedKeys", () => {
  it("leaves out what equals the example and what the kind has no field for", () => {
    expect(changedKeys({})).toEqual({});
    expect(changedKeys({ altitude: "3", elongation: "7" })).toEqual({
      elongation: "7",
    });
    expect(changedKeys({ example: GLOBAL.id, latitude: "3" })).toEqual({
      example: GLOBAL.id,
    });
  });

  it("reads back the same criterion for every example, change and cleared field", () => {
    for (const example of CRESCENT_EXAMPLES) {
      const states: CrescentState[] = [{ example: example.id }];
      for (const field of fieldsOf(example.criterion)) {
        const shown = fieldText(example.criterion, field);
        states.push(
          { example: example.id, [field]: `${shown}1` },
          { example: example.id, [field]: "" },
        );
      }
      for (const state of states) {
        const link = throughLink(state);
        expect(criterionFrom(link)).toEqual(criterionFrom(state));
        expect(changedKeys(link)).toEqual(link);
      }
    }
  });

  it("carries every field that changed", () => {
    const state = Object.fromEntries(
      CRESCENT_FIELDS.map((field) => [field, "x"]),
    );
    expect(changedKeys(state)).toEqual(state);
    expect(exampleOf(state)).toBe(SINGLE);
  });
});

describe("a tool that opens on another example", () => {
  const OPENING = "western-sumatra";

  it("has no keys for its opening example unchanged", () => {
    const state = criterionArgs({}, OPENING);
    expect(state).toEqual({ example: OPENING });
    expect(isOwnCriterion(state, OPENING)).toBe(false);
    expect(criterionKeys(state, OPENING)).toEqual({});
  });

  it("names any other example, the first one too", () => {
    for (const example of ["kuala-lumpur", SINGLE.id]) {
      expect(criterionKeys({ example }, OPENING)).toEqual({ example });
    }
  });

  it("opens on its own example for an id no example has", () => {
    expect(criterionArgs({ example: "nowhere" }, OPENING)).toEqual({
      example: OPENING,
    });
    expect(criterionKeys({ example: "nowhere" }, OPENING)).toEqual({});
  });
});

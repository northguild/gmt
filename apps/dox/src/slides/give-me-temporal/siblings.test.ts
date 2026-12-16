import { breakPieces, FAMILIES, KINDS, siblingRows } from "./siblings";

describe("the siblings matrix", () => {
  it("lists six kinds in the order the slide shows them, YearMonth left out", () => {
    expect(KINDS).toEqual(["Date", "Time", "DateTime", "Zoned", "Utc", "Unix"]);
    expect(FAMILIES).toEqual(["add", "diff", "startOf"]);
  });

  it("names every function as its job plus its kind", async () => {
    const rows = await siblingRows();
    expect(rows.map((r) => r.cells.map((c) => c.name))).toEqual(
      KINDS.map((kind) => FAMILIES.map((family) => `${family}${kind}`)),
    );
  });

  it("gives every cell the value the library gives for the call it shows", async () => {
    const results = Object.fromEntries(
      (await siblingRows()).map((r) => [r.kind, r.cells.map((c) => c.result)]),
    );
    expect(results).toEqual({
      Date: ["2027-02-28", "86 days", "2027-03-01"],
      Time: ["15:30:00", "225 minutes", "14:00:00"],
      DateTime: ["2027-02-28T14:30:00", "55 days", "2027-01-01T00:00:00"],
      Zoned: [
        "2027-03-28T04:30:00+03:00[Europe/Helsinki]",
        "23 hours",
        "2027-03-28T00:00:00+02:00[Europe/Helsinki]",
      ],
      Utc: ["2027-02-28T14:30:00Z", "55 days", "2027-01-01T00:00:00Z"],
      Unix: ["1801319400000", "3 days", "1801180800000"],
    });
  });

  it("writes each row's input the way its kind is written", async () => {
    const inputs = Object.fromEntries(
      (await siblingRows()).map((r) => [r.kind, r.input]),
    );
    expect(inputs).toEqual({
      Date: "2027-01-31",
      Time: "14:30",
      DateTime: "2027-01-31T14:30",
      Zoned: "2027-03-28T01:30[Europe/Helsinki]",
      Utc: "2027-01-31T14:30:00Z",
      Unix: "1801233000000",
    });
  });
});

describe("breakPieces", () => {
  it("puts a zone on its own piece and keeps dates and times whole", () => {
    expect(breakPieces("2027-03-28T01:30[Europe/Helsinki]")).toEqual([
      "2027-03-28",
      "T01:30",
      "[Europe/Helsinki]",
    ]);
    expect(breakPieces("2027-03-28T04:30:00+03:00[Europe/Helsinki]")).toEqual([
      "2027-03-28",
      "T04:30:00",
      "+03:00",
      "[Europe/Helsinki]",
    ]);
  });

  it("splits a date-time at T and leaves a lone date, time or count whole", () => {
    expect(breakPieces("2027-01-31T14:30:00Z")).toEqual([
      "2027-01-31",
      "T14:30:00Z",
    ]);
    expect(breakPieces("2027-01-31")).toEqual(["2027-01-31"]);
    expect(breakPieces("15:30:00")).toEqual(["15:30:00"]);
    expect(breakPieces("1801319400000")).toEqual(["1801319400000"]);
    expect(breakPieces("86 days")).toEqual(["86 days"]);
  });
});

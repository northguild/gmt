import { isComputed, type PublishedLimit } from "./published-limit";

const source = { title: "A table", href: "https://example.org/" };
const upTo: PublishedLimit = {
  lastYear: 20,
  yearLabel: "20",
  publisher: "a body",
  table: source,
  rule: source,
};
const between: PublishedLimit = {
  firstYear: 10,
  lastYear: 20,
  yearLabel: "20",
  table: source,
  rule: source,
};

describe("isComputed", () => {
  it.each`
    year  | open     | closed
    ${1}  | ${false} | ${true}
    ${9}  | ${false} | ${true}
    ${10} | ${false} | ${false}
    ${20} | ${false} | ${false}
    ${21} | ${true}  | ${true}
  `(
    "year $year: computed $open with no first year, $closed with one",
    ({ year, open, closed }) => {
      expect(isComputed(upTo, year)).toBe(open);
      expect(isComputed(between, year)).toBe(closed);
    },
  );
});

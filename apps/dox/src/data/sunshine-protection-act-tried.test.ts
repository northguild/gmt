import { diffDate } from "@northguild/gmt/plain/calculate";
import { partsText } from "./clock-change-text";
import {
  TRIED_BEFORE,
  triedBeforeBlocks,
} from "./sunshine-protection-act-tried";

const lanes = () => {
  const [block] = triedBeforeBlocks();
  if (block?.kind !== "visual" || block.visual.kind !== "lanes")
    throw new Error("the first block is not a lane");
  return block.visual;
};

describe("triedBeforeBlocks", () => {
  it("draws one lane for each place, in the order the list names them", () => {
    expect(lanes().rows.map((row) => row.label)).toEqual(
      TRIED_BEFORE.map((row) => row.place),
    );
  });

  it("places each stretch by its dates on one scale, so the later start sits further along", () => {
    const [us, uk, russia] = lanes().rows.map((row) => row.marks[0]);
    expect(us && uk && russia).toBeTruthy();
    expect(uk!.at).toBeLessThan(us!.at);
    expect(us!.at).toBeLessThan(russia!.at);
    for (const mark of [us!, uk!, russia!]) {
      expect(mark.at + (mark.span ?? 0)).toBeLessThanOrEqual(1);
    }
  });

  it("gives the stretch a width in proportion to its length in days", () => {
    const [uk, russia] = TRIED_BEFORE.slice(1);
    const [, ukMark, russiaMark] = lanes().rows.map((row) => row.marks[0]);
    const ukDays = diffDate(uk!.from, uk!.to, "days") as number;
    const russiaDays = diffDate(russia!.from, russia!.to, "days") as number;
    expect(ukMark!.span! / russiaMark!.span!).toBeCloseTo(
      ukDays / russiaDays,
      5,
    );
  });

  it("labels each tick with a year, from 1965 to 2015", () => {
    const labels = lanes().ticks.map((tick) => tick.label);
    expect(labels[0]).toBe("1965");
    expect(labels.at(-1)).toBe("2015");
  });

  it("lists each stretch with a source, then the review", () => {
    const [, list, review] = triedBeforeBlocks();
    if (list?.kind !== "ol") throw new Error("no list");
    expect(list.items).toHaveLength(TRIED_BEFORE.length);
    for (const item of list.items)
      expect(
        item.some((part) => typeof part === "object" && "href" in part),
      ).toBe(true);
    if (review?.kind !== "p") throw new Error("no review sentence");
    expect(partsText(review.parts)).toMatch(/157 studies/);
  });
});

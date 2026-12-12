import { coverage } from "../lib/zone-region-coverage";
import {
  US_SPLIT,
  splitFacts,
  splitFigure,
} from "./sunshine-protection-act-split";

describe("the US split drawing", () => {
  const facts = () => splitFacts(US_SPLIT);

  it("draws every zone that covers a state, and only those", () => {
    const drawn = facts().zones.map((zone) => zone.key);
    const covering = new Set(facts().regions.flatMap((r) => r.zones));
    expect(new Set(drawn).size).toBe(drawn.length);
    expect(new Set(drawn)).toEqual(covering);
    for (const zone of facts().zones) expect(zone.d).toMatch(/^M/);
  });

  it("gives every state an outline and a count point inside the drawing", () => {
    for (const region of facts().regions) {
      expect(region.d, region.name).toMatch(/^M/);
      expect(region.at[0], region.name).toBeGreaterThan(0);
      expect(region.at[0], region.name).toBeLessThan(facts().width);
      expect(region.at[1], region.name).toBeGreaterThan(0);
      expect(region.at[1], region.name).toBeLessThan(facts().height);
    }
  });

  it("counts the same new zones from the drawing as the coverage does", () => {
    const { mostNewZones } = coverage(
      US_SPLIT.regions,
      US_SPLIT.regionKey,
      US_SPLIT.zones,
      US_SPLIT.zoneKey,
      US_SPLIT,
    );
    const figure = splitFigure(facts());
    const map = figure.visuals.find((v) => v.kind === "split-map");
    if (map?.kind !== "split-map") throw new Error("no split map");
    const today = Number(/(\d+) zones/.exec(map.today)?.[1]);
    const alone = Number(/(\d+) zones/.exec(map.alone)?.[1]);
    expect(alone - today).toBe(mostNewZones);
    expect(today).toBe(facts().zones.length);
  });
});

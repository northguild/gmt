import {
  STANCES,
  STUDIES,
  researchFigure,
  stanceCounts,
} from "./sunshine-protection-act-studies";
import { partsText } from "./clock-change-text";

const table = () => {
  const [visual] = researchFigure().visuals;
  if (visual?.kind !== "stances")
    throw new Error("the research figure is not a stance chart");
  return visual;
};

const stanceOf = (name: string): string | undefined => {
  const hit = table().rows.find(
    (row) =>
      typeof row.name === "object" &&
      "link" in row.name &&
      row.name.link.startsWith(name),
  );
  return hit ? table().stances[hit.stance] : undefined;
};

describe("researchFigure", () => {
  it("holds the research as six rows, each a link and a stance read from the finding", () => {
    expect(table().rows).toHaveLength(6);
    expect(table().stances).toEqual([...STANCES]);
    expect(stanceOf("Society")).toBe("Standard time all year");
    expect(stanceOf("American Academy")).toBe("Standard time all year");
    expect(stanceOf("Three European")).toBe("Standard time all year");
    expect(stanceOf("European Commission")).toBe("Stop the changes");
    expect(stanceOf("2026 review")).toBe("Mixed or limited evidence");
    expect(stanceOf("Crash study")).toBe("Mixed or limited evidence");
    for (const row of table().rows)
      expect(typeof row.name === "object" && "href" in row.name).toBe(true);
  });

  it("puts the international society before the US academy", () => {
    const names = STUDIES.map((study) => study.source);
    expect(
      names.indexOf("Society for Research on Biological Rhythms"),
    ).toBeLessThan(names.indexOf("American Academy of Sleep Medicine"));
  });

  it("states the counts it draws, with none for daylight time all year", () => {
    expect(stanceCounts()).toEqual([3, 1, 0, 2]);
    expect(partsText(researchFigure().takeaway)).toBe(
      "3 of 6 sources favour standard time all year. None favours daylight time all year.",
    );
  });

  it("leaves nothing beside the table, so the table takes the panel's width", () => {
    expect(researchFigure().details).toEqual([]);
    expect(
      researchFigure().visuals.every((visual) => visual.kind === "stances"),
    ).toBe(true);
  });
});

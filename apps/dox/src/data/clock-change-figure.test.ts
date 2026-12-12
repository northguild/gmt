import {
  figuresMarkdown,
  visualMarkdown,
  type FigureVisual,
  type ImplicationFigure,
} from "./clock-change-figure";

const lanes: FigureVisual = {
  kind: "lanes",
  label: "Years",
  ticks: [{ at: 0, label: "Jan" }],
  rows: [
    { label: "2030", marks: [{ at: 0.1, series: 1, label: "Mar 10" }] },
    { label: "2031", marks: [] },
  ],
};

describe("visualMarkdown", () => {
  it("prints bars as a table of label and value", () => {
    const md = visualMarkdown({
      kind: "bars",
      label: "Zones",
      unit: "states",
      rows: [{ label: "One", value: 3 }],
    });
    expect(md).toContain("| Zones | states |");
    expect(md).toContain("| One | 3 |");
  });

  it("prints each lane's marks, and none for an empty lane", () => {
    const md = visualMarkdown(lanes).join("\n");
    expect(md).toContain("| 2030 | Mar 10 |");
    expect(md).toContain("| 2031 | none |");
  });

  it("escapes a pipe inside a cell", () => {
    const md = visualMarkdown({
      kind: "table",
      caption: "c",
      columns: [{ header: "A" }],
      rows: [[["x | y"]]],
    });
    expect(md.join("\n")).toContain("x \\| y");
  });
});

describe("figuresMarkdown", () => {
  const figure: ImplicationFigure = {
    id: "f",
    heading: "A figure",
    takeaway: ["Words."],
    visuals: [lanes],
    details: [],
    sources: ["Source."],
    caption: ["Caption."],
  };

  it("gives the section a heading, each figure an h3 and the note last", () => {
    const md = figuresMarkdown([figure], "Section", ["The note."]);
    const at = ["## Section", "### A figure", "The note."].map((text) =>
      md.indexOf(text),
    );
    expect(at.every((i) => i >= 0)).toBe(true);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });
});

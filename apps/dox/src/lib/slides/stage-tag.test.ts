/**
 * @vitest-environment jsdom
 *
 * The stage's one card over a pin: which zone it reads, that it labels a playing time-lapse, and
 * that it hides while something covers the Earth.
 */
/* oxlint-disable dox-test/no-markup-read, dox-test/no-implementation-assert, dox-test/no-class-query, testing-library/no-node-access */
import type { GlobeEngine } from "~/lib/globe/types";
import type { ZoneClock } from "./clocks";
import { resolvePlace } from "./places";
import { createStageTag, tagZone } from "./stage-tag";

const planet = resolvePlace("planet");
const home = "Asia/Tokyo";

describe("tagZone", () => {
  it("holds the slide's own zone on the planet", () => {
    expect(tagZone({ target: planet, dated: [], playing: false, home })).toBe(
      home,
    );
    expect(
      tagZone({ target: planet, dated: [], playing: false, home: null }),
    ).toBeNull();
  });

  it("holds on the zone a slide is bound for, and on what a lapse dates before that", () => {
    const tehran = resolvePlace("Asia/Tehran");
    expect(tagZone({ target: tehran, dated: [], playing: false, home })).toBe(
      "Asia/Tehran",
    );
    expect(
      tagZone({ target: tehran, dated: ["Asia/Tokyo"], playing: true, home }),
    ).toBe("Asia/Tokyo");
  });

  it("shows none while a lapse that dates no zone plays, on the Moon, or over the whole route", () => {
    expect(
      tagZone({ target: planet, dated: [], playing: true, home }),
    ).toBeNull();
    for (const name of ["moon", "overview"])
      expect(
        tagZone({
          target: resolvePlace(name),
          dated: [],
          playing: false,
          home,
        }),
      ).toBeNull();
  });
});

describe("createStageTag", () => {
  const clock: ZoneClock = {
    time: "23:30",
    date: "2024-02-29",
    offset: "+09:00",
  };
  let host: HTMLElement;
  let hidden: Set<string>;
  let covered: boolean;

  /** A globe that sees every pin but those in `hidden`, told apart by longitude. */
  const globe = {
    project: ([lng]: readonly [number, number]) => ({
      x: 100,
      y: 100,
      visible: ![...hidden].some(
        (zone) => (resolvePlace(zone) as { lng: number }).lng === lng,
      ),
    }),
  } as unknown as GlobeEngine;

  const mount = () =>
    createStageTag({
      host,
      covered: () => covered,
      clockOf: (zone) => (zone === "Europe/Paris" ? null : clock),
    });
  const card = () => host.querySelector("[data-stage-tag]")!;

  beforeEach(() => {
    host = document.createElement("div");
    document.body.append(host);
    hidden = new Set();
    covered = false;
  });

  afterEach(() => {
    host.remove();
  });

  it("reads one zone, with its time, date and offset, over its pin", () => {
    const tag = mount();
    tag.sync("Asia/Tokyo", false);
    tag.follow(globe);
    expect(tag.zone()).toBe("Asia/Tokyo");
    expect(card()).toHaveTextContent("Asia/Tokyo");
    expect(card()).toHaveTextContent("23:30");
    expect(card()).toHaveTextContent("UTC+09:00");
    expect(card()).toHaveAttribute("data-shown");
    tag.destroy();
    expect(host.querySelector("[data-stage-tag]")).toBeNull();
  });

  it("labels the card while a time-lapse plays, and drops the label after", () => {
    const tag = mount();
    tag.sync("Asia/Tokyo", true);
    expect(card()).toHaveTextContent("Time-lapse");
    tag.sync("Asia/Tokyo", false);
    expect(card()).not.toHaveTextContent("Time-lapse");
    tag.sync(null, false);
    expect(tag.zone()).toBeNull();
    expect(card()).toHaveProperty("hidden", true);
  });

  it("hides while the Earth is covered, while its pin is out of sight, and until its clock can be read", () => {
    const tag = mount();
    tag.sync("Asia/Tokyo", false);
    covered = true;
    tag.follow(globe);
    expect(card()).not.toHaveAttribute("data-shown");
    covered = false;
    hidden.add("Asia/Tokyo");
    tag.follow(globe);
    expect(card()).not.toHaveAttribute("data-shown");
    tag.sync("Europe/Paris", false);
    tag.follow(globe);
    expect(card()).toHaveProperty("hidden", true);
    expect(card()).not.toHaveAttribute("data-shown");
  });
});

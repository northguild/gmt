/**
 * @vitest-environment jsdom
 *
 * The stage's one card over a pin: which zones it reads, how slowly it walks them, and that it
 * passes over a pin on the far side of the Earth and hides while something covers the Earth.
 */
/* oxlint-disable dox-test/no-markup-read, dox-test/no-implementation-assert, dox-test/no-class-query, testing-library/no-node-access */
import type { GlobeEngine } from "~/lib/globe/types";
import type { ZoneClock } from "./clocks";
import { resolvePlace } from "./places";
import { createStageTag, tagZones } from "./stage-tag";

const planet = resolvePlace("planet");
const lit = new Set(["Asia/Tokyo", "Europe/London", "America/New_York"]);

describe("tagZones", () => {
  it("walks the lit clocks west to east on the planet", () => {
    expect(
      tagZones({ target: planet, dated: [], playing: false, lit }),
    ).toEqual(["America/New_York", "Europe/London", "Asia/Tokyo"]);
  });

  it("holds on the zone a slide is bound for, and on what a lapse dates before that", () => {
    const tehran = resolvePlace("Asia/Tehran");
    expect(
      tagZones({ target: tehran, dated: [], playing: false, lit }),
    ).toEqual(["Asia/Tehran"]);
    expect(
      tagZones({ target: tehran, dated: ["Asia/Tokyo"], playing: true, lit }),
    ).toEqual(["Asia/Tokyo"]);
  });

  it("shows none while a lapse that dates no zone plays, on the Moon, or over the whole route", () => {
    expect(tagZones({ target: planet, dated: [], playing: true, lit })).toEqual(
      [],
    );
    for (const name of ["moon", "overview"])
      expect(
        tagZones({
          target: resolvePlace(name),
          dated: [],
          playing: false,
          lit,
        }),
      ).toEqual([]);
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
  let reduced: boolean;
  let draws: number;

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
      win: window,
      reduced: () => reduced,
      covered: () => covered,
      clockOf: (zone) => (zone === "Europe/Paris" ? null : clock),
      draw: () => {
        draws++;
      },
    });
  const card = () => host.querySelector("[data-stage-tag]")!;

  beforeEach(() => {
    vi.useFakeTimers();
    host = document.createElement("div");
    document.body.append(host);
    hidden = new Set();
    covered = false;
    reduced = false;
    draws = 0;
  });

  afterEach(() => {
    vi.useRealTimers();
    host.remove();
  });

  it("reads one zone, with its time, date and offset, over its pin", () => {
    const tag = mount();
    tag.sync(["Asia/Tokyo"]);
    tag.follow(globe);
    expect(tag.zone()).toBe("Asia/Tokyo");
    expect(card()).toHaveTextContent("Asia/Tokyo");
    expect(card()).toHaveTextContent("23:30");
    expect(card()).toHaveTextContent("UTC+09:00");
    expect(card()).toHaveAttribute("data-shown");
    tag.destroy();
    expect(host.querySelector("[data-stage-tag]")).toBeNull();
  });

  it("moves on every few seconds, fading out first, and passes over a pin it cannot see", () => {
    const tag = mount();
    tag.follow(globe);
    tag.sync(["America/New_York", "Europe/London", "Asia/Tokyo"]);
    expect(tag.zone()).toBe("America/New_York");
    hidden.add("Europe/London");
    vi.advanceTimersByTime(4499);
    expect(card()).not.toHaveAttribute("data-fading");
    vi.advanceTimersByTime(1);
    expect(card()).toHaveAttribute("data-fading");
    expect(tag.zone()).toBe("America/New_York");
    vi.advanceTimersByTime(450);
    expect(card()).not.toHaveAttribute("data-fading");
    expect(tag.zone()).toBe("Asia/Tokyo");
    expect(draws).toBe(1);
  });

  it("moves at once under reduced motion", () => {
    reduced = true;
    const tag = mount();
    tag.follow(globe);
    tag.sync(["America/New_York", "Asia/Tokyo"]);
    vi.advanceTimersByTime(4500);
    expect(card()).not.toHaveAttribute("data-fading");
    expect(tag.zone()).toBe("Asia/Tokyo");
  });

  it("keeps its zone when the list it walks changes but still holds it", () => {
    const tag = mount();
    tag.sync(["America/New_York", "Asia/Tokyo"]);
    vi.advanceTimersByTime(4500 + 450);
    expect(tag.zone()).toBe("Asia/Tokyo");
    tag.sync(["Europe/London", "Asia/Tokyo"]);
    expect(tag.zone()).toBe("Asia/Tokyo");
    tag.sync([]);
    expect(tag.zone()).toBeNull();
    expect(card()).toHaveProperty("hidden", true);
  });

  it("hides while the Earth is covered, while its pin is out of sight, and until its clock can be read", () => {
    const tag = mount();
    tag.sync(["Asia/Tokyo"]);
    covered = true;
    tag.follow(globe);
    expect(card()).not.toHaveAttribute("data-shown");
    covered = false;
    hidden.add("Asia/Tokyo");
    tag.follow(globe);
    expect(card()).not.toHaveAttribute("data-shown");
    tag.sync(["Europe/Paris"]);
    tag.follow(globe);
    expect(card()).toHaveProperty("hidden", true);
    expect(card()).not.toHaveAttribute("data-shown");
  });
});

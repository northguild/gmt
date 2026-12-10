/**
 * @vitest-environment jsdom
 *
 * The 24-hour clock that stands where the Earth would be. Reading the venue's time is its own
 * module's test (`title-clock.test.ts`) and is faked here at 18:43:20.
 */
/*
 * The clock lives in the aria-hidden space layer and is decoration: the slides carry every word.
 * Its contract is the size and place it takes over the Earth's disc, the turn of its hands and the
 * phase it publishes on the layer for the stylesheet, so those hooks are what is asserted.
 */
/* oxlint-disable dox-test/no-markup-read, dox-test/no-implementation-assert, dox-test/no-class-query, testing-library/no-node-access */
import { heldFrames } from "~/test/held-frames";
import { installJsdomShims, stubReducedMotion } from "~/test/jsdom-shims";
import { formatZonedToParts } from "@northguild/gmt/zoned/format";
import { dialDate, handAngles } from "./earth-clock-face";
import { mountEarthClock } from "./earth-clock";
import { SHARD_COUNT } from "./clock-shatter";
import { HAND_MS, SWEEP_MS } from "./hand-sweep";

installJsdomShims();

type WallTime = {
  hour: number;
  minute: number;
  second: number;
  zoned: string;
};

const venue = vi.hoisted(() => ({
  zones: [] as string[],
  aheads: [] as (number | undefined)[],
  time: null as WallTime | null,
  held: {} as Record<string, WallTime>,
}));
vi.mock("./title-clock", () => ({
  loadClock: async (zone: string) => {
    venue.zones.push(zone);
    return {
      read: (ahead?: number) => {
        venue.aheads.push(ahead);
        return venue.time;
      },
      at: (utc: string) => venue.held[utc] ?? null,
      untilNextSecond: () => 1000,
    };
  },
}));

let abort: AbortController;
let host: HTMLElement;
/** Undoes what a test stubbed, in `afterEach`. */
const undo: (() => void)[] = [];

beforeEach(() => {
  venue.zones.length = 0;
  venue.aheads.length = 0;
  venue.time = {
    hour: 18,
    minute: 43,
    second: 20,
    zoned: "2026-12-15T18:43:20+02:00[Europe/Helsinki]",
  };
  abort = new AbortController();
  host = document.createElement("div");
  document.body.append(host);
});

afterEach(() => {
  abort.abort();
  host.remove();
  undo.splice(0).forEach((fn) => fn());
});

const mount = () =>
  mountEarthClock(host, {
    signal: abort.signal,
    zone: "Europe/Helsinki",
    city: "Helsinki",
  });

const face = (): HTMLElement | null =>
  host.querySelector<HTMLElement>("[data-earth-clock-face]");
const hand = (name: string): Element | null =>
  host.querySelector(`[data-hand="${name}"]`);

describe("the Earth's clock", () => {
  it("reads the zone's time and turns the hands to it, the hour hand once a day", async () => {
    mount();
    await vi.waitFor(() => expect(hand("second")).toHaveAttribute("transform"));
    expect(venue.zones).toEqual(["Europe/Helsinki"]);
    // 18:43:20 is 1123⅓ minutes into the day, at a quarter of a degree a minute.
    expect(hand("hour")).toHaveAttribute("transform", "rotate(280.833 50 50)");
    expect(hand("minute")).toHaveAttribute("transform", "rotate(260 50 50)");
    expect(hand("second")).toHaveAttribute("transform", "rotate(120 50 50)");
  });

  describe("the first time", () => {
    it("stands the hands at 00 with no date until gmt has the time", () => {
      mount();
      // The hands show at 00 from the start; the stylesheet hides the date and the offset until dated.
      expect(face()).not.toHaveAttribute("data-timed");
      expect(face()).not.toHaveAttribute("data-dated");
      expect(hand("hour")).not.toHaveAttribute("transform");
      expect(host.querySelector("[data-calendar-day]")).toHaveTextContent("");
    });

    it("sets the hands, the date and the offset at once when the clock is not standing", async () => {
      const frames = vi.spyOn(window, "requestAnimationFrame");
      mount();
      await vi.waitFor(() => expect(face()).toHaveAttribute("data-dated"));
      expect(face()).toHaveAttribute("data-timed");
      expect(hand("hour")).toHaveAttribute(
        "transform",
        "rotate(280.833 50 50)",
      );
      expect(hand("minute")).toHaveAttribute("transform", "rotate(260 50 50)");
      expect(hand("second")).toHaveAttribute("transform", "rotate(120 50 50)");
      expect(face()).toHaveTextContent("UTC+02:00");
      expect(frames).not.toHaveBeenCalled();
    });

    it("sets the hands at once at a held instant when the hold comes first", async () => {
      venue.held["2027-03-28T01:00:00Z"] = {
        hour: 4,
        minute: 0,
        second: 0,
        zoned: "2027-03-28T04:00:00+03:00[Europe/Helsinki]",
      };
      mount().hold("2027-03-28T01:00:00Z");
      await vi.waitFor(() => expect(face()).toHaveAttribute("data-timed"));
      expect(hand("hour")).toHaveAttribute("transform", "rotate(60 50 50)");
    });
  });

  describe("the sweep", () => {
    /** The roll groups that carry a transform, by field. */
    const turning = (): string[] =>
      [...host.querySelectorAll("[data-roll]")]
        .filter((g) => g.hasAttribute("transform"))
        .map((g) => g.getAttribute("data-roll")!);
    const hidden = (): number =>
      host.querySelectorAll("[data-legend-offset] tspan[visibility]").length;
    const text = (hook: string) => host.querySelector(`[${hook}]`);

    /** Mounts a standing clock with the frame loop held, once its first read has begun. */
    async function standing() {
      const run = heldFrames();
      const clock = mount();
      clock.set("on");
      await vi.waitFor(() => expect(face()).toHaveAttribute("data-timed"));
      return { run, clock };
    }

    it("turns the hands from 00 to a time aimed at its landing", async () => {
      const { run } = await standing();
      expect(hand("hour")).toHaveAttribute("transform", "rotate(0 50 50)");
      expect(hand("second")).toHaveAttribute("transform", "rotate(0 50 50)");
      expect(venue.aheads).toContain(SWEEP_MS);
      run(SWEEP_MS + 48);
      expect(hand("hour")).toHaveAttribute(
        "transform",
        "rotate(280.833 50 50)",
      );
      expect(hand("minute")).toHaveAttribute("transform", "rotate(260 50 50)");
      expect(hand("second")).toHaveAttribute("transform", "rotate(120 50 50)");
    });

    it("rolls the date in as the hour hand lands, and leaves it written", async () => {
      const { run } = await standing();
      run(HAND_MS - 100);
      expect(face()).not.toHaveAttribute("data-dated");
      expect(text("data-calendar-day")).toHaveTextContent("");
      run(240);
      // Mid-roll the changed fields are carried between their old place and the next.
      expect(turning().sort()).toEqual(["day", "month", "weekday"]);
      const lift = host
        .querySelector('[data-roll="day"]')!
        .getAttribute("transform")!;
      expect(Number(/-?[\d.]+\)$/.exec(lift)![0].slice(0, -1))).toBeLessThan(0);
      run(SWEEP_MS + 48);
      expect(turning()).toEqual([]);
      expect(text("data-calendar-day")).toHaveTextContent("15");
      expect(text("data-calendar-month")).toHaveTextContent("DEC");
      expect(text("data-calendar-weekday")).toHaveTextContent("TUE");
    });

    it("types the offset in, a character at a time, and shows it whole at the end", async () => {
      const { run } = await standing();
      run(HAND_MS + 150);
      expect(hidden()).toBeGreaterThan(0);
      expect(hidden()).toBeLessThan(9);
      // The ones still to come are the last ones.
      const spans = [...host.querySelectorAll("[data-legend-offset] tspan")];
      const flags = spans.map((t) => t.hasAttribute("visibility"));
      expect(flags).toEqual([...flags].sort());
      run(SWEEP_MS + 48);
      expect(hidden()).toBe(0);
      expect(face()).toHaveTextContent("UTC+02:00");
    });

    /** Steps the frames a few at a time to the end, listing the roll groups seen turning. */
    const watch = (run: (ms: number) => void) => {
      const seen = new Set<string>();
      let typed = 0;
      for (let k = 0; k < 120; k++) {
        run(16);
        turning().forEach((name) => seen.add(name));
        typed = Math.max(typed, hidden());
      }
      return { seen: [...seen].sort(), typed };
    };

    it("sweeps again on unlock, rolling only the fields that changed", async () => {
      const { run, clock } = await standing();
      run(SWEEP_MS + 48);
      venue.held["2026-12-15T16:00:00Z"] = {
        hour: 18,
        minute: 0,
        second: 0,
        zoned: "2026-12-15T18:00:00+02:00[Europe/Helsinki]",
      };
      venue.held["2026-12-16T16:00:00Z"] = {
        hour: 18,
        minute: 0,
        second: 0,
        zoned: "2026-12-16T18:00:00+02:00[Europe/Helsinki]",
      };
      // The same day and offset: only the hands move.
      clock.hold("2026-12-15T16:00:00Z");
      expect(watch(run)).toEqual({ seen: [], typed: 0 });
      expect(hand("hour")).toHaveAttribute("transform", "rotate(270 50 50)");
      // The next day: the day and the weekday roll, and the month does not.
      clock.hold("2026-12-16T16:00:00Z");
      expect(watch(run)).toEqual({ seen: ["day", "weekday"], typed: 0 });
      expect(text("data-calendar-day")).toHaveTextContent("16");
      expect(text("data-calendar-weekday")).toHaveTextContent("WED");
    });

    it("retypes the offset only when it changed", async () => {
      const { run, clock } = await standing();
      run(SWEEP_MS + 48);
      venue.held["2027-03-28T01:00:00Z"] = {
        hour: 4,
        minute: 0,
        second: 0,
        zoned: "2027-03-28T04:00:00+03:00[Europe/Helsinki]",
      };
      clock.hold("2027-03-28T01:00:00Z");
      expect(watch(run).typed).toBeGreaterThan(0);
      expect(face()).toHaveTextContent("UTC+03:00");
    });

    it.each([
      ["a build's instant", "snap"],
      ["a clock that is not standing", "off"],
      ["reduced motion", "reduced"],
    ])("sets everything at once for %s", async (_, kind) => {
      const frames = vi.spyOn(window, "requestAnimationFrame");
      if (kind === "reduced") undo.push(stubReducedMotion(true));
      venue.held["2027-03-28T01:00:00Z"] = {
        hour: 4,
        minute: 0,
        second: 0,
        zoned: "2027-03-28T04:00:00+03:00[Europe/Helsinki]",
      };
      const clock = mount();
      if (kind !== "off") clock.set("on");
      clock.hold("2027-03-28T01:00:00Z", { snap: kind === "snap" });
      await vi.waitFor(() => expect(face()).toHaveAttribute("data-dated"));
      expect(hand("hour")).toHaveAttribute("transform", "rotate(60 50 50)");
      expect(face()).toHaveTextContent("UTC+03:00");
      expect(text("data-calendar-day")).toHaveTextContent("28");
      expect(turning()).toEqual([]);
      expect(hidden()).toBe(0);
      expect(frames).not.toHaveBeenCalled();
    });

    it("jumps from a build's instant as well as to it", async () => {
      const { run, clock } = await standing();
      run(SWEEP_MS + 48);
      venue.held["2027-03-28T00:59:00Z"] = {
        hour: 2,
        minute: 59,
        second: 0,
        zoned: "2027-03-28T02:59:00+02:00[Europe/Helsinki]",
      };
      clock.hold("2027-03-28T00:59:00Z", { snap: true });
      expect(hand("hour")).toHaveAttribute("transform", "rotate(44.75 50 50)");
      clock.hold(null, { snap: false });
      expect(hand("hour")).toHaveAttribute(
        "transform",
        "rotate(280.833 50 50)",
      );
    });

    it("draws nothing on a tick while it sweeps, and keeps the chain", async () => {
      const timers: (() => void)[] = [];
      vi.spyOn(globalThis, "setTimeout").mockImplementation(((cb: () => void) =>
        timers.push(cb)) as unknown as typeof setTimeout);
      const { run } = await standing();
      run(HAND_MS / 2);
      const before = hand("hour")!.getAttribute("transform");
      const scheduled = timers.length;
      timers.at(-1)!();
      expect(hand("hour")).toHaveAttribute("transform", before!);
      expect(timers.length).toBe(scheduled + 1);
    });

    it("settles the dial to a fresh read when it shatters mid-sweep, so every shard copies it at rest", async () => {
      const { run, clock } = await standing();
      run(HAND_MS + 100);
      clock.set("shatter");
      run(200);
      const shards = [...host.querySelectorAll("[data-shard]")];
      expect(shards).toHaveLength(SHARD_COUNT);
      for (const shard of shards) {
        expect(shard.querySelector('[data-hand="hour"]')).toHaveAttribute(
          "transform",
          "rotate(280.833 50 50)",
        );
        expect(shard.querySelector("[data-calendar-day]")).toHaveTextContent(
          "15",
        );
        expect(shard.querySelector("[data-roll-in]")).toBeNull();
      }
    });

    it("draws nothing more once aborted", async () => {
      const { run } = await standing();
      run(HAND_MS / 2);
      const orphan = hand("hour")!;
      const before = orphan.getAttribute("transform");
      abort.abort();
      run(SWEEP_MS);
      expect(orphan).toHaveAttribute("transform", before!);
    });
  });

  it("leaves the hands at 00 for a zone gmt has no time for", async () => {
    venue.time = null;
    mount();
    await vi.waitFor(() => expect(venue.zones).toHaveLength(1));
    await Promise.resolve();
    expect(hand("hour")).not.toHaveAttribute("transform");
    expect(face()).not.toHaveAttribute("data-timed");
  });

  it("puts midnight straight up and noon straight down", () => {
    expect(handAngles({ hour: 0, minute: 0, second: 0 }).hour).toBe(0);
    expect(handAngles({ hour: 12, minute: 0, second: 0 }).hour).toBe(180);
    expect(handAngles({ hour: 6, minute: 30, second: 30 })).toEqual({
      hour: 97.625,
      minute: 183,
      second: 180,
    });
  });

  it("holds the hands and the date at an instant, and ticks the zone's time again when let go", async () => {
    venue.held["2027-03-28T01:00:00Z"] = {
      hour: 4,
      minute: 0,
      second: 0,
      zoned: "2027-03-28T04:00:00+03:00[Europe/Helsinki]",
    };
    const clock = mount();
    clock.hold("2027-03-28T01:00:00Z");
    await vi.waitFor(() => expect(face()).toHaveTextContent("UTC+03:00"));
    expect(hand("hour")).toHaveAttribute("transform", "rotate(60 50 50)");
    expect(hand("second")).toHaveAttribute("transform", "rotate(0 50 50)");
    expect(host.querySelector("[data-calendar-day]")).toHaveTextContent("28");
    clock.hold(null);
    expect(hand("hour")).toHaveAttribute("transform", "rotate(280.833 50 50)");
    expect(face()).toHaveTextContent("UTC+02:00");
  });

  it("writes the city on the dial", () => {
    mount();
    expect(face()).toHaveTextContent("HELSINKI");
  });

  it("writes the zone's date in the calendar window and its offset under the city", async () => {
    mount();
    await vi.waitFor(() => expect(face()).toHaveTextContent("UTC+02:00"));
    const text = (hook: string) => host.querySelector(`[${hook}]`);
    expect(text("data-calendar-day")).toHaveTextContent("15");
    expect(text("data-calendar-month")).toHaveTextContent("DEC");
    expect(text("data-calendar-weekday")).toHaveTextContent("TUE");
  });

  it("reads the date from the zoned string, not from UTC", () => {
    // 01:30 in Helsinki on 1 January is still 31 December in UTC.
    expect(
      dialDate(
        "2027-01-01T01:30:00+02:00[Europe/Helsinki]",
        formatZonedToParts,
      ),
    ).toEqual({ month: "JAN", day: "1", weekday: "FRI", offset: "UTC+02:00" });
    expect(
      dialDate("2027-02-06T23:56:00+08:00[Asia/Shanghai]", formatZonedToParts),
    ).toEqual({ month: "FEB", day: "6", weekday: "SAT", offset: "UTC+08:00" });
    expect(dialDate("not a date", formatZonedToParts)).toBeNull();
  });

  it("stops the hour hand short of the numerals, so the hour it points at stays legible", () => {
    mount();
    const tip = Math.min(
      ...hand("hour")!
        .querySelector("polygon")!
        .getAttribute("points")!
        .split(" ")
        .map((p) => Number(p.split(",")[1])),
    );
    const numeral = host.querySelector("[data-numeral]")!;
    // The 00 numeral is centred at y = 50 - 21.4 and is 3.3 units tall.
    const numeralFoot =
      Number(numeral.getAttribute("y")) +
      Number(numeral.getAttribute("font-size")) / 2;
    expect(tip).toBeGreaterThan(numeralFoot);
  });

  it("lays its rim on the Earth's rim: the rim is 40 of the face's 100 units", () => {
    const clock = mount();
    clock.fit({ x: 500, y: 300, radius: 160 });
    expect(face()).toHaveStyle({
      width: "400px",
      height: "400px",
      transform: "translate(300px, 100px)",
    });
  });

  it("publishes its phase on the layer, and none when off", () => {
    const clock = mount();
    expect(host).not.toHaveAttribute("data-earth-clock");
    clock.set("on");
    expect(host).toHaveAttribute("data-earth-clock", "on");
    clock.set("shatter");
    expect(host).toHaveAttribute("data-earth-clock", "shatter");
    clock.set("off");
    expect(host).not.toHaveAttribute("data-earth-clock");
  });

  it("publishes the disc's centre on the layer, for the Earth to grow from", () => {
    const clock = mount();
    clock.fit({ x: 500, y: 300, radius: 160 });
    // The two properties are the contract with the Earth's `transform-origin`, which jsdom does not run.
    /* oxlint-disable dox-test/no-house-class */
    expect(host.style.getPropertyValue("--gmt-earth-x")).toBe("500px");
    expect(host.style.getPropertyValue("--gmt-earth-y")).toBe("300px");
    /* oxlint-enable dox-test/no-house-class */
  });

  it("breaks into copies of the dial on shatter, and sweeps them away when it ends", async () => {
    const clock = mount();
    clock.set("on");
    clock.set("shatter");
    const shards = host.querySelectorAll("[data-shard]");
    // The cracks are in at once; the copies follow over the next frames, and the dial hides when
    // the last is in.
    expect(shards).toHaveLength(SHARD_COUNT);
    expect(face()).not.toHaveAttribute("data-broken");
    await vi.waitFor(() => expect(face()).toHaveAttribute("data-broken"));
    for (const shard of shards) {
      // Each copy drops its gradients, which stay with the dial the copies point at.
      expect(shard.querySelector("[data-hands]")).not.toBeNull();
      expect(shard.querySelector("defs")).toBeNull();
    }
    clock.set("shatter");
    expect(host.querySelectorAll("[data-shard]")).toHaveLength(SHARD_COUNT);
    clock.set("off");
    expect(host.querySelectorAll("[data-shard]")).toHaveLength(0);
    expect(face()).not.toHaveAttribute("data-broken");
    clock.set("shatter");
    abort.abort();
    expect(host.querySelectorAll("[data-shard]")).toHaveLength(0);
  });

  it("leaves the mark, the city and the offset off a plain dial, keeps the calendar, and puts them back", async () => {
    const clock = mount();
    await vi.waitFor(() => expect(face()).toHaveTextContent("UTC+02:00"));
    clock.plain(true);
    expect(face()).toHaveAttribute("data-plain");
    expect(host.querySelector("[data-legend]")).toHaveTextContent("HELSINKI");
    expect(host.querySelector("[data-calendar-day]")).toHaveTextContent("15");
    clock.set("on");
    clock.set("shatter");
    // The shards are copies inside the plain clock, so they break plain too.
    await vi.waitFor(() =>
      expect(
        host.querySelector("[data-plain] [data-shard] [data-legend]"),
      ).not.toBeNull(),
    );
    clock.plain(false);
    expect(face()).not.toHaveAttribute("data-plain");
  });

  it("takes itself and its phase away when the signal aborts", () => {
    const clock = mount();
    clock.set("on");
    abort.abort();
    expect(face()).toBeNull();
    expect(host).not.toHaveAttribute("data-earth-clock");
  });
});

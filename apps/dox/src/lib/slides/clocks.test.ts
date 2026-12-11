import { nearestZones, stampClock, WALL_PINS, zoneClock } from "./clocks";

/** Eighteen zones spread round the planet: more than the wall has shards for. */
const ZONES = [
  "Pacific/Niue",
  "America/New_York",
  "Europe/London",
  "Asia/Kolkata",
  "Asia/Kathmandu",
  "Asia/Shanghai",
  "Australia/Lord_Howe",
  "Pacific/Chatham",
  "Pacific/Apia",
  "Europe/Helsinki",
  "Europe/Madrid",
  "Africa/Lagos",
  "Africa/Nairobi",
  "Asia/Tehran",
  "Asia/Tokyo",
  "Asia/Manila",
  "America/Sao_Paulo",
  "America/Mexico_City",
];

describe("nearestZones", () => {
  it("returns the nearest zones first", () => {
    expect(nearestZones(ZONES, [139.69, 35.69], 2)).toEqual([
      "Asia/Tokyo",
      "Asia/Shanghai",
    ]);
  });

  it("has twelve to give for the wall", () => {
    expect(nearestZones(ZONES, [0, 0], WALL_PINS)).toHaveLength(WALL_PINS);
    expect(new Set(ZONES).size).toBe(ZONES.length);
  });
});

describe("zoneClock", () => {
  it("is the local time to the minute, the date and the offset", () => {
    expect(
      zoneClock("Asia/Tokyo", () => "2024-02-29T23:30+09:00[Asia/Tokyo]"),
    ).toEqual({ time: "23:30", date: "2024-02-29", offset: "+09:00" });
    expect(
      zoneClock(
        "America/Sao_Paulo",
        () => "2024-02-29T11:05-03:00[America/Sao_Paulo]",
      ),
    ).toEqual({ time: "11:05", date: "2024-02-29", offset: "-03:00" });
  });

  it("is null when the time cannot be read", () => {
    expect(zoneClock("Asia/Tokyo", () => "")).toBeNull();
  });
});

describe("stampClock", () => {
  it("is a time-lapse stamp's time and date, with no offset", () => {
    expect(stampClock("2026-11-19T00:12")).toEqual({
      time: "00:12",
      date: "2026-11-19",
      offset: null,
    });
    expect(stampClock("")).toBeNull();
  });
});

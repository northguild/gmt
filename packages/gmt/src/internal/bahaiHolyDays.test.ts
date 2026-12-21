import { describe, expect, it } from "vitest";
import { isoDateString } from "./epochDay";
import { deltaTSeconds } from "./astronomy/deltaT";
import { newMoonTT } from "./astronomy/newMoon";
import { sunPositionAt } from "./astronomy/sunLongitude";
import { birthOfTheBabEpochDay } from "./bahaiHolyDays";
import { nawRuzEpochDay, tehranSunsetUT } from "./computedCalendar/bahai";

const EPOCH_JD = 2_440_587.5;
const SECONDS_PER_DAY = 86_400;
const MEAN_NEW_MOON_JD = 2_451_550.1;
const DAYS_PER_LUNATION = 29.530588861;

/** The Julian Day in UT of the new moon of lunation `k`. */
function newMoonUT(k: number): number {
  const jdTT = newMoonTT(k);
  const year = 1970 + (jdTT - EPOCH_JD) / 365.2425;

  return jdTT - deltaTSeconds(year) / SECONDS_PER_DAY;
}

/** The first lunation whose new moon comes after `jdUT`. */
function lunationAfter(jdUT: number): number {
  let k = Math.floor((jdUT - MEAN_NEW_MOON_JD) / DAYS_PER_LUNATION) - 2;
  while (newMoonUT(k) <= jdUT) {
    k++;
  }

  return k;
}

/** The ISO date of the Birth of the Báb when the eighth moon is counted from `jdUT`. */
function babCountedFrom(jdUT: number): string {
  const moon = newMoonUT(lunationAfter(jdUT) + 7);
  const moonDate = Math.floor(moon - EPOCH_JD);
  const moonDay = moon < tehranSunsetUT(moonDate) ? moonDate : moonDate + 1;

  return isoDateString(moonDay + 1);
}

describe("birthOfTheBabEpochDay", () => {
  it("counts days from 1970-01-01", () => {
    // 2015-11-13, the date the World Centre publishes for 172: 1447372800 s of Unix time.
    expect(birthOfTheBabEpochDay(172)).toBe(16_752);
  });

  it.each`
    year
    ${171}
    ${362}
    ${183.5}
  `("throws for $year", ({ year }) => {
    expect(() => birthOfTheBabEpochDay(year)).toThrow(RangeError);
  });
});

describe("where the eighth new moon is counted from", () => {
  // The World Centre's table dates 191 on 2034-11-12 and 210 on 2053-11-11. Counting from the
  // start of the Naw-Rúz day gives another date in 191, and counting from the equinox another in
  // 210, so only the sunset that ends the day matches.
  it.each`
    year   | published
    ${191} | ${"2034-11-12"}
    ${210} | ${"2053-11-11"}
  `(
    "year $year is $published only when counted from the sunset that ends Naw-Rúz",
    ({ year, published }) => {
      const nawRuz = nawRuzEpochDay(year);

      expect(isoDateString(birthOfTheBabEpochDay(year))).toBe(published);
      expect(babCountedFrom(tehranSunsetUT(nawRuz))).toBe(published);
      expect(babCountedFrom(tehranSunsetUT(nawRuz - 1))).not.toBe(published);
    },
  );

  it("has a new moon on 20 March 2053 after the equinox and inside the Naw-Rúz day of 210", () => {
    const nawRuz = nawRuzEpochDay(210);
    const moon = newMoonUT(lunationAfter(tehranSunsetUT(nawRuz - 1)));
    const { longitude } = sunPositionAt(
      moon + deltaTSeconds(2053.2) / SECONDS_PER_DAY,
    );

    expect(isoDateString(nawRuz)).toBe("2053-03-20");
    expect(moon).toBeLessThan(tehranSunsetUT(nawRuz));
    // The Sun is already in Aries: a longitude just above 0, not just below 360.
    expect(longitude).toBeLessThan(1);
    expect(babCountedFrom(moon - 0.01)).not.toBe("2053-11-11");
  });
});

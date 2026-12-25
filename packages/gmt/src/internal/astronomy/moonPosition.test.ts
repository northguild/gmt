import { describe, expect, it } from "vitest";
import {
  LATITUDE_TERMS,
  LONGITUDE_AND_DISTANCE_TERMS,
  moonPositionAt,
} from "./moonPosition";
import { newMoonTT } from "./newMoon";
import { nutationAt, sunPositionAt } from "./sunLongitude";

/** The sum of each column of a table. */
function columnSums(rows: readonly (readonly number[])[]): number[] {
  return rows[0].map((_, column) =>
    rows.reduce((total, row) => total + row[column], 0),
  );
}

/** The angle from `b` to `a` in degrees, from -180 to 180. */
function turnBetween(a: number, b: number): number {
  const difference = a - b;

  return difference - 360 * Math.round(difference / 360);
}

/*
 * Column sums of the tables in `lunar-longitude`, `lunar-latitude` and `lunar-distance`, the open
 * code of Calendrical Calculations, which takes them from Meeus ch. 47. A dropped, repeated or
 * altered term changes a sum.
 */
describe("the Moon's tables", () => {
  it("has 60 terms in longitude and distance with the source's column sums", () => {
    expect(LONGITUDE_AND_DISTANCE_TERMS).toHaveLength(60);
    expect(columnSums(LONGITUDE_AND_DISTANCE_TERMS)).toEqual([
      97, 8, -2, -4, 8_279_751, -28_257_908,
    ]);
  });

  it("has 60 terms in latitude with the source's column sums", () => {
    expect(LATITUDE_TERMS).toHaveLength(60);
    expect(columnSums(LATITUDE_TERMS)).toEqual([95, 2, 3, -6, 6_044_003]);
  });
});

describe("moonPositionAt against the published example", () => {
  // Meeus, example 47.a (1992 April 12, 0h TD), as the documentation of PyMeeus also prints it.
  it("gives the longitude before nutation, the latitude and the distance at JD 2448724.5", () => {
    const jd = 2_448_724.5;
    const { longitude, latitude, distance } = moonPositionAt(jd);
    const nutation = nutationAt((jd - 2_451_545) / 36_525).inLongitude;

    expect(longitude - nutation).toBeCloseTo(133.162655, 6);
    expect(latitude).toBeCloseTo(-3.229126, 6);
    expect(distance).toBeCloseTo(368_409.7, 1);
  });

  it("gives the apparent longitude 133.16726 at JD 2448724.5", () => {
    expect(
      Math.abs(moonPositionAt(2_448_724.5).longitude - 133.16726),
    ).toBeLessThan(0.00002);
  });
});

describe("moonPositionAt against JPL DE440", () => {
  // Longitude and latitude: the apparent geocentric place on the ecliptic and equinox of date.
  // Distance: the geometric one between the two centres. The range JPL gives with an apparent place
  // follows light in the frame of the Solar System, where the Earth moves 38 km in the 1.3 seconds
  // the light takes, so it differs by up to that much and is not this quantity.
  it.each`
    jd                   | longitude   | latitude   | distance
    ${2457308.5}         | ${199.2847} | ${1.6542}  | ${405690}
    ${2461089.654166667} | ${337.4765} | ${-0.1351} | ${382034.7}
    ${2461119.141666667} | ${6.6401}   | ${2.4418}  | ${371308.8}
    ${2463746.5}         | ${74.7527}  | ${-4.1802} | ${372728.6}
    ${2488069.5}         | ${157.4003} | ${1.0927}  | ${371711.2}
    ${2506118}           | ${8.5259}   | ${-4.9797} | ${367718.9}
  `(
    "at JD $jd TT the Moon is at $longitude, $latitude and $distance km",
    ({ jd, longitude, latitude, distance }) => {
      const moon = moonPositionAt(jd);

      expect(Math.abs(turnBetween(moon.longitude, longitude))).toBeLessThan(
        0.004,
      );
      expect(Math.abs(moon.latitude - latitude)).toBeLessThan(0.002);
      expect(Math.abs(moon.distance - distance)).toBeLessThan(15);
    },
  );
});

describe("moonPositionAt against the new moon and the Sun", () => {
  // At a new moon the two apparent longitudes are equal; the Moon gains 0.5 degree an hour.
  it.each`
    k
    ${207}
    ${315}
    ${2535}
  `("the Moon meets the Sun at the new moon of lunation $k", ({ k }) => {
    const jd = newMoonTT(k);
    const moon = moonPositionAt(jd).longitude;

    expect(
      Math.abs(turnBetween(moon, sunPositionAt(jd).longitude)),
    ).toBeLessThan(0.006);
  });
});

describe("moonPositionAt over its range", () => {
  it("stays within the Moon's orbit on every tenth day from 2016 to 2204", () => {
    const outside: number[] = [];
    // JD 2457388.5 is 2016-01-01 and JD 2526412.5 is 2204-12-25.
    for (let jd = 2_457_388.5; jd <= 2_526_412.5; jd += 10) {
      const { longitude, latitude, distance } = moonPositionAt(jd);
      const isInside =
        longitude >= 0 &&
        longitude < 360 &&
        Math.abs(latitude) <= 5.4 &&
        distance >= 356_000 &&
        distance <= 407_000;
      if (!isInside) {
        outside.push(jd);
      }
    }

    expect(outside).toEqual([]);
  });
});

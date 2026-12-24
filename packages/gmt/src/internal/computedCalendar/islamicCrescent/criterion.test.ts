import { describe, expect, it } from "vitest";
import { hostileProxy, revokedProxy } from "../../../test/hostileValues";
import type {
  CrescentGlobalCriterion,
  CrescentPlaceCriterion,
} from "../../../types";
import { readCrescentCriterion } from "./criterion";

const place: CrescentPlaceCriterion = {
  kind: "place",
  minimumAltitude: 3,
  minimumElongation: 6.4,
  altitudeFrame: "topocentric",
  elongationFrame: "geocentric",
  places: [{ latitude: 3.139, longitude: 101.6869 }],
  timeZone: "Asia/Kuala_Lumpur",
};
const extension = {
  places: [{ latitude: 56.8136, longitude: -158.8622 }],
  dawnPlace: { latitude: -41.29, longitude: 174.78 },
  dawnSunAltitude: -18,
};
const global: CrescentGlobalCriterion = {
  kind: "global",
  minimumAltitude: 5,
  minimumElongation: 8,
  altitudeFrame: "geocentric",
  extension,
};

/** `value` without the member `key`. */
function without(value: object, key: string): object {
  return Object.fromEntries(
    Object.entries(value).filter(([name]) => name !== key),
  );
}

/** A copy of `value` that counts how often each member is read. */
function counted(value: object, reads: Record<string, number>): object {
  return new Proxy(value, {
    get(target, key, receiver) {
      reads[String(key)] = (reads[String(key)] ?? 0) + 1;
      return Reflect.get(target, key, receiver);
    },
  });
}

describe("readCrescentCriterion reads a valid criterion", () => {
  it.each`
    label                               | value
    ${"place"}                          | ${place}
    ${"global with an extension"}       | ${global}
    ${"global with extension: null"}    | ${{ ...global, extension: null }}
    ${"a UTC offset as the zone"}       | ${{ ...place, timeZone: "+08:00" }}
    ${"altitude -90"}                   | ${{ ...place, minimumAltitude: -90 }}
    ${"altitude 90"}                    | ${{ ...place, minimumAltitude: 90 }}
    ${"elongation 0"}                   | ${{ ...place, minimumElongation: 0 }}
    ${"elongation 180"}                 | ${{ ...place, minimumElongation: 180 }}
    ${"latitudes 65 and -65"}           | ${{ ...place, places: [{ latitude: 65, longitude: 0 }, { latitude: -65, longitude: 0 }] }}
    ${"longitudes 180 and -180"}        | ${{ ...place, places: [{ latitude: 0, longitude: 180 }, { latitude: 0, longitude: -180 }] }}
    ${"dawn at sun altitude 0"}         | ${{ ...global, extension: { ...extension, dawnSunAltitude: 0 } }}
    ${"dawn at sun altitude -30"}       | ${{ ...global, extension: { ...extension, dawnPlace: { latitude: 36, longitude: 0 }, dawnSunAltitude: -30 } }}
    ${"dawn at -18 from latitude 48.5"} | ${{ ...global, extension: { ...extension, dawnPlace: { latitude: 48.5, longitude: 0 } } }}
  `("$label: every member is kept", ({ value }) => {
    expect(readCrescentCriterion(value)).toStrictEqual(value);
  });

  it("leaves out members it does not use, a height among them", () => {
    const value = {
      ...place,
      name: "mine",
      extension: "not a member of this kind",
      places: [{ latitude: 3.139, longitude: 101.6869, height: 60 }],
    };

    expect(readCrescentCriterion(value)).toStrictEqual(place);
  });

  it("ignores a hostile member that the other kind owns", () => {
    const value = {
      ...global,
      get places(): never {
        throw new Error("not read");
      },
    };

    expect(readCrescentCriterion(value)).toStrictEqual(global);
  });

  it("gives a copy that later changes to the caller's value do not reach", () => {
    const value = structuredClone(global);
    const read = readCrescentCriterion(value);
    value.minimumAltitude = 0;
    if (value.extension !== null) {
      value.extension.dawnSunAltitude = 0;
      value.extension.dawnPlace.latitude = 0;
      value.extension.places[0].latitude = 0;
    }

    expect(read).toStrictEqual(global);
  });

  it.each`
    kind        | value
    ${"place"}  | ${place}
    ${"global"} | ${global}
  `("reads each member of the $kind kind once", ({ value }) => {
    const reads: Record<string, number> = {};
    readCrescentCriterion(counted(value, reads));

    expect(reads).toStrictEqual(
      Object.fromEntries(Object.keys(value).map((key) => [key, 1])),
    );
  });
});

describe("readCrescentCriterion refuses", () => {
  it.each`
    label                | value
    ${"undefined"}       | ${undefined}
    ${"null"}            | ${null}
    ${"a string"}        | ${"place"}
    ${"a number"}        | ${3}
    ${"an array"}        | ${[place]}
    ${"{}"}              | ${{}}
    ${"a hostile proxy"} | ${hostileProxy()}
    ${"a revoked proxy"} | ${revokedProxy()}
    ${"kind: 'city'"}    | ${{ ...place, kind: "city" }}
  `("$label as the criterion", ({ value }) => {
    expect(readCrescentCriterion(value)).toBeNull();
  });

  it.each(Object.keys(place))("a place criterion without %s", (key) => {
    expect(readCrescentCriterion(without(place, key))).toBeNull();
  });

  it.each(Object.keys(global))("a global criterion without %s", (key) => {
    expect(readCrescentCriterion(without(global, key))).toBeNull();
  });

  it.each(Object.keys(extension))("an extension without %s", (key) => {
    expect(
      readCrescentCriterion({
        ...global,
        extension: without(extension, key),
      }),
    ).toBeNull();
  });

  it.each`
    member                 | label              | value
    ${"minimumAltitude"}   | ${"NaN"}           | ${NaN}
    ${"minimumAltitude"}   | ${"Infinity"}      | ${Infinity}
    ${"minimumAltitude"}   | ${"'3'"}           | ${"3"}
    ${"minimumAltitude"}   | ${"3n"}            | ${3n}
    ${"minimumAltitude"}   | ${"new Number(3)"} | ${new Number(3)}
    ${"minimumAltitude"}   | ${"90.000001"}     | ${90.000001}
    ${"minimumAltitude"}   | ${"-90.000001"}    | ${-90.000001}
    ${"minimumElongation"} | ${"NaN"}           | ${NaN}
    ${"minimumElongation"} | ${"'6.4'"}         | ${"6.4"}
    ${"minimumElongation"} | ${"-0.000001"}     | ${-0.000001}
    ${"minimumElongation"} | ${"180.000001"}    | ${180.000001}
    ${"altitudeFrame"}     | ${"'apparent'"}    | ${"apparent"}
    ${"elongationFrame"}   | ${"'Geocentric'"}  | ${"Geocentric"}
    ${"timeZone"}          | ${"''"}            | ${""}
    ${"timeZone"}          | ${"'Not/AZone'"}   | ${"Not/AZone"}
    ${"timeZone"}          | ${"8"}             | ${8}
  `("$member: $label", ({ member, value }) => {
    expect(readCrescentCriterion({ ...place, [member]: value })).toBeNull();
  });

  const oneHole: unknown[] = [];
  oneHole[1] = place.places[0];

  it.each`
    label                            | places
    ${"[]"}                          | ${[]}
    ${"a sparse array"}              | ${oneHole}
    ${"an array-like"}               | ${{ 0: { latitude: 0, longitude: 0 }, length: 1 }}
    ${"one place, no array"}         | ${{ latitude: 0, longitude: 0 }}
    ${"[longitude, latitude] pairs"} | ${[[139.77, 35.68]]}
    ${"latitude 65.000001"}          | ${[{ latitude: 65.000001, longitude: 0 }]}
    ${"latitude -65.000001"}         | ${[{ latitude: -65.000001, longitude: 0 }]}
    ${"longitude 180.1"}             | ${[{ latitude: 0, longitude: 180.1 }]}
    ${"a bad second place"}          | ${[{ latitude: 0, longitude: 0 }, null]}
    ${"a revoked proxy"}             | ${revokedProxy()}
  `("places: $label, in both kinds", ({ places }) => {
    expect(readCrescentCriterion({ ...place, places })).toBeNull();
    expect(
      readCrescentCriterion({ ...global, extension: { ...extension, places } }),
    ).toBeNull();
  });

  it.each`
    label                           | value
    ${"undefined"}                  | ${undefined}
    ${"false"}                      | ${false}
    ${"{}"}                         | ${{}}
    ${"a hostile proxy"}            | ${hostileProxy()}
    ${"sun altitude 0.1"}           | ${{ ...extension, dawnSunAltitude: 0.1 }}
    ${"sun altitude -31"}           | ${{ ...extension, dawnSunAltitude: -31 }}
    ${"sun altitude NaN"}           | ${{ ...extension, dawnSunAltitude: NaN }}
    ${"dawnPlace: null"}            | ${{ ...extension, dawnPlace: null }}
    ${"dawn at 50 N"}               | ${{ ...extension, dawnPlace: { latitude: 50, longitude: 0 } }}
    ${"dawn at 50 S"}               | ${{ ...extension, dawnPlace: { latitude: -50, longitude: 0 } }}
    ${"dawn at 48.55 N, the limit"} | ${{ ...extension, dawnPlace: { latitude: 48.55, longitude: 0 } }}
  `("extension: $label", ({ value }) => {
    expect(readCrescentCriterion({ ...global, extension: value })).toBeNull();
  });
});

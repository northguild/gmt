import type {
  CrescentCriterion,
  CrescentExtension,
  CrescentFrame,
} from "../../../types/islamic-crescent-calendar";
import { isZoneId } from "../../inputChecks";
import { isObject } from "../../isObject";
import { type Position, readPosition } from "../../position";

/**
 * The highest latitude of an observing place. The Sun sets there on every day of the year; past
 * about 65.7 degrees it does not.
 */
const MAX_LATITUDE = 65;
/** The Sun's greatest declination in degrees, rounded up from the obliquity of the ecliptic. */
const MAX_SUN_DECLINATION = 23.45;
/** The lowest Sun altitude a dawn may name, in degrees. */
const MIN_DAWN_ALTITUDE = -30;

/** Whether `value` is a number from `minimum` to `maximum` inclusive. NaN is not. */
function isWithin(
  value: unknown,
  minimum: number,
  maximum: number,
): value is number {
  return typeof value === "number" && value >= minimum && value <= maximum;
}

/** Whether `value` names a frame. */
function isFrame(value: unknown): value is CrescentFrame {
  return value === "topocentric" || value === "geocentric";
}

/** A place without its height, which no crescent value uses, or `null`. */
function readPlace(value: unknown): Position | null {
  const position = readPosition(value);

  return (
    position && { latitude: position.latitude, longitude: position.longitude }
  );
}

/**
 * The observing places, or `null` for anything but an array of one or more places at latitudes from
 * -65 to 65. The length and each entry are read once.
 *
 * Cost: one read per entry; stops at the first bad one.
 */
function readPlaces(value: unknown): Position[] | null {
  if (!Array.isArray(value)) return null;

  const { length } = value;
  const places: Position[] = [];
  for (let index = 0; index < length; index++) {
    const place = readPlace(value[index]);
    if (!place || Math.abs(place.latitude) > MAX_LATITUDE) return null;
    places.push(place);
  }

  return places.length > 0 ? places : null;
}

/** The rule for a sighting after 24:00 UT, or `null` when it is not valid. */
function readExtension(value: unknown): CrescentExtension | null {
  if (!isObject(value)) return null;

  const {
    places: givenPlaces,
    dawnPlace: givenDawnPlace,
    dawnSunAltitude,
  } = value as Record<string, unknown>;
  const places = readPlaces(givenPlaces);
  const dawnPlace = readPlace(givenDawnPlace);

  if (
    !places ||
    !dawnPlace ||
    !isWithin(dawnSunAltitude, MIN_DAWN_ALTITUDE, 0) ||
    // At midsummer midnight the Sun stands 90 - latitude - declination degrees under the horizon.
    // Past this limit there is a day without the dawn.
    !(Math.abs(dawnPlace.latitude) + MAX_SUN_DECLINATION - dawnSunAltitude < 90)
  ) {
    return null;
  }

  return { places, dawnPlace, dawnSunAltitude };
}

/** The members both kinds have, or `null` when one is not valid. */
function readShared(members: Record<string, unknown>) {
  const { minimumAltitude, minimumElongation, altitudeFrame } = members;

  return isWithin(minimumAltitude, -90, 90) &&
    isWithin(minimumElongation, 0, 180) &&
    isFrame(altitudeFrame)
    ? { minimumAltitude, minimumElongation, altitudeFrame }
    : null;
}

type SharedMembers = NonNullable<ReturnType<typeof readShared>>;

/** The rest of a `"place"` criterion, or `null` when a member is not valid. */
function readPlaceKind(
  members: Record<string, unknown>,
  shared: SharedMembers,
): CrescentCriterion | null {
  const { elongationFrame, places: givenPlaces, timeZone } = members;
  const places = readPlaces(givenPlaces);

  return places &&
    isFrame(elongationFrame) &&
    typeof timeZone === "string" &&
    isZoneId(timeZone)
    ? { kind: "place", ...shared, elongationFrame, places, timeZone }
    : null;
}

/** The rest of a `"global"` criterion, or `null` when a member is not valid. */
function readGlobalKind(
  members: Record<string, unknown>,
  shared: SharedMembers,
): CrescentCriterion | null {
  const { extension: givenExtension } = members;
  if (givenExtension === null) {
    return { kind: "global", ...shared, extension: null };
  }
  const extension = readExtension(givenExtension);

  return extension && { kind: "global", ...shared, extension };
}

/** `readCrescentCriterion` without the guard against a getter or a Proxy that throws. */
function readMembers(
  members: Record<string, unknown>,
): CrescentCriterion | null {
  const { kind } = members;
  if (kind !== "place" && kind !== "global") return null;

  const shared = readShared(members);
  if (!shared) return null;

  return kind === "place"
    ? readPlaceKind(members, shared)
    : readGlobalKind(members, shared);
}

/**
 * Read a crescent criterion from a caller's value, or `null`.
 *
 * - Every member of the kind is required, `extension: null` included. Nothing is coerced.
 * - Each member is read at most once, and only the members its kind has.
 * - The result is a new object, so a later change to the caller's value does not reach it. Members
 *   it does not use are left out, a place's `height` among them.
 * - It never throws. A throwing getter, a throwing Proxy or a revoked Proxy gives `null`.
 *
 * Cost: one read per place.
 *
 * @param value the caller's candidate criterion
 * @returns a new criterion, or `null` when `value` is not valid
 *
 * @example readCrescentCriterion({ kind: "global", minimumAltitude: 5, minimumElongation: 8, altitudeFrame: "geocentric", extension: null }) // the same members
 * @example readCrescentCriterion({ kind: "global", minimumAltitude: 5, minimumElongation: 8, altitudeFrame: "geocentric" }) // null
 */
export function readCrescentCriterion(
  value: unknown,
): CrescentCriterion | null {
  if (!isObject(value)) return null;

  try {
    return readMembers(value as Record<string, unknown>);
  } catch {
    return null;
  }
}

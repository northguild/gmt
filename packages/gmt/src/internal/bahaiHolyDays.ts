import { deltaTSecondsAt, EPOCH_JD, SECONDS_PER_DAY } from "./astronomy/deltaT";
import {
  DAYS_PER_LUNATION,
  MEAN_NEW_MOON_JD,
  newMoonTT,
} from "./astronomy/newMoon";
import {
  BAHAI_LAST_EPOCH_DAY,
  nawRuzEpochDay,
  tehranSunsetUT,
} from "./computedCalendar/bahai";

/** The lunations tried for the first new moon after Naw-Rúz. */
const FIRST_MOON_TRIES = 3;

/** The Julian Day in UT of the new moon of lunation `k`. */
function newMoonUT(k: number): number {
  const jdTT = newMoonTT(k);

  return jdTT - deltaTSecondsAt(jdTT) / SECONDS_PER_DAY;
}

/**
 * The lunation of the first new moon after a Julian Day in UT. The first try is more than 29 days
 * before that moment and the third is the first mean new moon after it. A true new moon can come up
 * to 15 hours before its mean; at no Naw-Rúz from 172 to 361 BE does that put the third try too
 * early.
 */
function firstNewMoonAfter(jdUT: number): number {
  const start = Math.floor((jdUT - MEAN_NEW_MOON_JD) / DAYS_PER_LUNATION) - 1;
  for (let k = start; k < start + FIRST_MOON_TRIES; k++) {
    if (newMoonUT(k) > jdUT) {
      return k;
    }
  }
  throw new RangeError(`No new moon found after Julian Day ${jdUT}`);
}

/**
 * The epoch day of the Birth of the Báb in a Badíʿ year, read as the ISO date on which the holy day
 * ends at sunset. The Birth of Baháʼu'lláh is the next day.
 *
 * The two days are "the first and the second day following the occurrence of the eighth new moon
 * after Naw-Rúz", with Tehran as the point of reference (Universal House of Justice, message of
 * 10 July 2014). The message does not say from which moment the moons count. The World Centre's
 * table, "Badíʿ dates 172 to 221 BE", does: only the sunset that ends the Naw-Rúz day gives all 50
 * rows. The sunset that starts it gets 191 and 210 wrong, and the equinox gets 210 wrong, because
 * the new moon of 20 March 2053 falls between the equinox and the end of that day.
 *
 * Cost: fixed, at most four new moons and two sunsets once the year start is known.
 *
 * @throws RangeError for a year that is not a whole number from 172 to 361
 */
export function birthOfTheBabEpochDay(year: number): number {
  const nawRuz = nawRuzEpochDay(year);
  // `nawRuzEpochDay` also gives the start of 362, the end of the last year.
  if (nawRuz > BAHAI_LAST_EPOCH_DAY) {
    throw new RangeError(`Outside the Baháʼí calendar's range: ${year}`);
  }
  const eighthMoon = newMoonUT(firstNewMoonAfter(tehranSunsetUT(nawRuz)) + 7);
  const moonDate = Math.floor(eighthMoon - EPOCH_JD);
  // A moon before sunset falls in the Badíʿ day that ends on its date, a later one in the next.
  const moonDay =
    eighthMoon < tehranSunsetUT(moonDate) ? moonDate : moonDate + 1;

  return moonDay + 1;
}

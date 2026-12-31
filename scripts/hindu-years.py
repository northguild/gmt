# /// script
# requires-python = ">=3.9"
# dependencies = ["skyfield==1.55", "jplephem==2.24", "numpy>=2.0.2"]
# ///
"""Computes the Hindu month tables of packages/gmt/src/internal/lunisolar/:
`hinduLunisolarMonths.ts` (months from 1983-04-14 to 2123-11-18) and `hinduSolarMonths.ts`
(months from Mesha 1983 to Simha 2123).

Usage: uv run scripts/hindu-years.py <folder holding de440s.bsp>

A development tool. Nothing imports it and CI does not run it. It prints the three table strings on
stdout, one line each (lunisolar months, leap months, solar months), and the near ties on stderr.

Needs the JPL DE440 ephemeris, short version, which is not in this repository:
https://ssd.jpl.nasa.gov/ftp/eph/planets/bsp/de440s.bsp (32,726,016 bytes)
SHA-256 c1c7feeab882263fc493a9d5a5b2ddd71b54826cdf65d8d17a76126b260a49f2

Time: all civil days are at UTC+5:30. Delta T is measured to 2025 and GMT's model from 2026
(`lib/de440_sun.py`). Every instant compared below is in TT.

Positions: apparent geocentric longitudes of date from DE440. The sidereal longitude is the apparent
longitude - nutation in longitude - mean ayanamsa, the ayanamsa of The Indian Astronomical Ephemeris
(AYANAMSA below). A tithi is 12 degrees of elongation, numbered 1 to 30 from the new moon. Sunrise
and sunset are the Sun's centre 47' below the horizon (31' refraction, 16' semidiameter), as
Rashtriya Panchang defines them, from the Sun's geocentric position (`lib/de440_sun.py`).

Lunisolar rule, at the Central Station (82.5 E, 23 11' N), new-moon months:
1. a civil day's tithi is that at its sunrise;
2. a month's first day is the first whose sunrise falls after the new moon;
3. the sidereal sign of the Sun at that new moon names the month: Mina is 1 (Chaitra), Mesha 2, to
   Kumbha 12;
4. if the next new moon falls in the same sign, this month is the leap (adhika) month;
5. a sign with no new moon is an expunged (kshaya) month: the script stops.
The year (Shaka era) begins with the first month numbered 1, leap or not.

Published tie: on 2 March 2018 the computed tithi 15 ends 0.63 s before sunrise, so the rule gives
16. Rashtriya Panchang prints 15 for that day, and the rule's altitude, given to 1', cannot settle
it. The table holds 15: the month from 2018-02-16 skips 16. The script stops if the computed margin
is 5 s or more.

Solar rules. A month starts by the moment the Sun's sidereal longitude reaches a multiple of 30
degrees (the sankranti). The day of a sankranti runs from sunrise to the next sunrise at the place:
- odia, Bhubaneswar 20.2961 N 85.8245 E: the sankranti's day;
- tamil, Chennai 13.0827 N 80.2707 E: that day if before sunset, else the next;
- malayalam, Thiruvananthapuram 8.5241 N 76.9366 E: that day if before three fifths of the daylight
  (sunrise to sunset) have passed, else the next;
- bengali, Kolkata 22.5726 N 88.3639 E: the next day if before midnight (halfway from sunset to the
  next sunrise), else the day after that. Within 24 minutes of midnight, Karkata (90 degrees) takes
  the next day, Makara (270) the day after that, and any other the next day when the tithi at that
  day's sunrise is still current at the sankranti, else the day after that.

Two readings of the Calendar Reform Committee's report. It gives the malayalam limit as 18 ghatikas
or, "more correctly", 3/5 of the day: GMT takes 3/5 of the daylight, which fits Kerala's own dates
for 1 Makaram 1193 (2018-01-15) and 1 Chingam 1199 (2023-08-17); Rashtriya Panchang prints
2018-01-14 and 2023-08-18. It does not define midnight for bengali: GMT takes the middle of the
night, which the Panchang's starts on 2021-05-16 and 2025-05-16 fit, while clock midnight gives
15 May for both.
"""

import sys

import numpy as np

sys.dont_write_bytecode = True  # no __pycache__ under scripts/, which other tools walk

from skyfield.framelib import ecliptic_frame
from skyfield.searchlib import find_discrete

from lib.de440_sun import DAY_SECONDS, load_de440, sun_events
from lib.lunisolar_years import DIGITS, UNIX_EPOCH_JD, civil_day, epoch_day, offset_from

FIRST_DAY = (1983, 4, 14)
MONTHS = 1739  # to 2123-11-18
FIRST_SHAKA, LAST_SHAKA = 1905, 2045
SOLAR_MONTHS = 1685  # Mesha 1983 to Simha 2123
INDIA = offset_from(5.5)
SUN_ALTITUDE = -47 / 60
CENTRAL_STATION = (23 + 11 / 60, 82.5)
PLACES = {
    "odia": (20.2961, 85.8245),
    "tamil": (13.0827, 80.2707),
    "malayalam": (8.5241, 76.9366),
    "bengali": (22.5726, 88.3639),
}
# Arcseconds, in powers of T, Julian centuries of TT from J2000.0.
AYANAMSA = (
    23 * 3600 + 51 * 60 + 25.53,
    5028.796195,
    1.1054348,
    0.00007964,
    -0.00023857,
    -0.0000000383,
)
TIE_MONTH, TIE_DAY, TIE_TITHI, TIE_LIMIT_SECONDS = (2018, 2, 16), (2018, 3, 2), 15, 5.0
MALAYALAM_LIMIT = 3 / 5  # of the daylight, from sunrise
BENGALI_WINDOW = 24 * 60 / DAY_SECONDS
KARKATA, MAKARA = 3, 9  # sign indexes, Mesha 0
# (tamil, malayalam, bengali) minus the Odia start, in days: the index is the digit's low part.
SOLAR_OFFSETS = [(0, 0, 1), (0, 1, 1), (1, 1, 1), (1, 1, 2)]


class Sky:
    def __init__(self, folder):
        self.ts, self.eph = load_de440(folder)

    def longitude(self, t, name):
        observed = self.eph["earth"].at(t).observe(self.eph[name]).apparent()
        return observed.frame_latlon(ecliptic_frame)[1].degrees

    def elongation(self, tt):
        t = self.ts.tt_jd(tt)
        return (self.longitude(t, "moon") - self.longitude(t, "sun")) % 360

    def tithis(self, tt):
        return (self.elongation(tt) // 12).astype(int) + 1

    def sidereal_sun(self, t):
        centuries = (t.tt - 2451545.0) / 36525
        ayanamsa = sum(c * centuries**i for i, c in enumerate(AYANAMSA))
        nutation = np.degrees(t._nutation_angles_radians[0])
        return (self.longitude(t, "sun") - nutation - ayanamsa / 3600) % 360

    def search(self, classify, step_days, first, last):
        """The TT of each change of `classify` and the value it changes to."""
        classify.step_days = step_days
        span = self.ts.utc(first, 1, 1), self.ts.utc(last, 12, 31)
        times, values = find_discrete(*span, classify, epsilon=1e-7)
        return times.tt, values

    def new_moons(self, first, last):
        def half(t):
            return (self.elongation(t.tt) // 180).astype(int)

        times, values = self.search(half, 5, first, last)
        return times[values == 0]

    def sankrantis(self, first, last):
        def sign(t):
            return (self.sidereal_sun(t) // 30).astype(int)

        return self.search(sign, 10, first, last)

    def civil_day(self, tt):
        return civil_day(tt - self.ts.delta_t_function(tt) / DAY_SECONDS, INDIA)


def chunked(function, values, size=4000):
    return np.concatenate([function(values[i : i + size]) for i in range(0, len(values), size)])


def date_of(day):
    return str(np.datetime64(int(day), "D"))


def lunisolar(sky):
    """The packed months and the leap digits, and prints the near ties."""
    moons = sky.new_moons(1983, 2123)
    signs = (chunked(lambda tt: sky.sidereal_sun(sky.ts.tt_jd(tt)), moons) // 30).astype(int)

    first_day = epoch_day(*FIRST_DAY)
    days = np.arange(first_day - 2, epoch_day(2123, 12, 31))
    rises, _ = sun_events(sky.ts, sky.eph, *CENTRAL_STATION, SUN_ALTITUDE, days)
    elongations = chunked(sky.elongation, rises)
    tithis = (elongations // 12).astype(int) + 1
    starts = np.searchsorted(rises, moons, side="right")  # index of the first sunrise after each
    first = int(np.searchsorted(days[starts[starts < len(days)]], first_day))
    if days[starts[first]] != first_day:
        sys.exit(f"the first month starts on {date_of(days[starts[first]])}")

    # Near ties: the time from each sunrise to the nearest change of tithi.
    rate = (chunked(sky.elongation, rises + 600 / DAY_SECONDS) - elongations) % 360 / 600
    margins = np.abs(elongations - np.round(elongations / 12) * 12) / rate
    end = int(starts[first + MONTHS])
    for i in range(int(starts[first]), end):
        if margins[i] < 20:
            print(f"tithi {date_of(days[i])}: {margins[i]:.2f} s", file=sys.stderr)

    tie = int(np.searchsorted(days, epoch_day(*TIE_DAY)))
    if not margins[tie] < TIE_LIMIT_SECONDS or tithis[tie] != TIE_TITHI + 1:
        sys.exit(f"published tie: tithi {tithis[tie]}, margin {margins[tie]:.2f} s")
    print(f"published tie: {margins[tie]:.2f} s, {tithis[tie]} to {TIE_TITHI}", file=sys.stderr)
    tithis[tie] = TIE_TITHI

    packed, leaps, year = [], {}, None
    tie_months = 0
    for n in range(first, first + MONTHS):
        step = (signs[n + 1] - signs[n]) % 12
        if step > 1:
            sys.exit(f"expunged month after {date_of(days[starts[n]])}")
        number = (signs[n] + 1) % 12 + 1
        month = [int(x) for x in tithis[starts[n] : starts[n + 1]]]
        skipped = [x for x in range(1, 31) if x not in month]
        repeated = [x for x in range(1, 31) if month.count(x) == 2]
        if (
            len(month) not in (29, 30)
            or len(skipped) > 2
            or len(repeated) > 2
            or skipped[:2] == [1, 2]
            or len(month) != 30 - len(skipped) + len(repeated)
            or month != sorted(month)
        ):
            sys.exit(f"bad month at {date_of(days[starts[n]])}: {month}")
        if days[starts[n]] == epoch_day(*TIE_MONTH):
            tie_months += 1
            if TIE_TITHI + 1 not in skipped or TIE_TITHI in skipped:
                sys.exit(f"the published tie's month skips {skipped}")
        s1, s2 = (skipped + [0, 0])[:2]
        r1, r2 = (repeated + [0, 0])[:2]
        value = ((s1 * 31 + s2) * 31 + r1) * 31 + r2
        packed.append("".join(DIGITS[value // 36**i % 36] for i in range(3, -1, -1)))
        if number == 1 and year is None:
            year = FIRST_SHAKA
        elif number == 1 and not (step_before == 0 and number == number_before):
            year += 1
        if step == 0:
            leaps[year] = number
        step_before, number_before = step, number
    if tie_months != 1 or year != LAST_SHAKA:
        sys.exit(f"{tie_months} tie months, last year {year}")
    last_day = days[end]
    print(f"lunisolar: {date_of(first_day)} to {date_of(last_day - 1)}, {last_day - first_day} days,"
          f" {len(leaps)} leap months", file=sys.stderr)
    digits = "".join(DIGITS[leaps.get(y, 0)] for y in range(FIRST_SHAKA, LAST_SHAKA + 1))
    return "".join(packed), digits


def solar(sky):
    """The solar month digits, and prints the closest month start of each rule."""
    times, signs = sky.sankrantis(1983, 2123)
    first = next(i for i in range(len(times)) if signs[i] == 0)
    times, signs = times[first : first + SOLAR_MONTHS + 1], signs[first : first + SOLAR_MONTHS + 1]
    if len(times) != SOLAR_MONTHS + 1 or any(signs[i] != i % 12 for i in range(len(signs))):
        sys.exit("the sankrantis do not run Mesha, Vrishabha, ...")

    # The civil day of each sankranti and the two before and after it.
    civil = np.array([sky.civil_day(float(t)) for t in times])
    days = np.unique(civil[:, None] + np.arange(-2, 3))
    starts = {}
    for rule, place in PLACES.items():
        rises, sets = sun_events(sky.ts, sky.eph, *place, SUN_ALTITUDE, days)
        index = np.searchsorted(rises, times, side="right") - 1  # the sankranti's day
        if np.any(days[index + 1] != days[index] + 1):
            sys.exit(f"{rule}: a sankranti's day is not in the computed days")
        day, rise, set_, next_rise = days[index], rises[index], sets[index], rises[index + 1]
        if rule == "odia":
            start, margin = day, np.minimum(times - rise, next_rise - times)
        elif rule == "tamil":
            start, margin = day + (times >= set_), np.abs(times - set_)
        elif rule == "malayalam":
            limit = rise + MALAYALAM_LIMIT * (set_ - rise)
            start, margin = day + (times >= limit), np.abs(times - limit)
        else:
            midnight = (set_ + next_rise) / 2
            start = day + np.where(times < midnight, 1, 2)
            margin = np.abs(np.abs(times - midnight) - BENGALI_WINDOW)
            near = np.abs(times - midnight) <= BENGALI_WINDOW
            current = sky.tithis(rise) == sky.tithis(times)
            tie = np.where(current, 1, 2)
            tie = np.where(signs == KARKATA, 1, np.where(signs == MAKARA, 2, tie))
            start = np.where(near, day + tie, start)
        closest = int(np.argmin(margin))
        print(f"{rule}: closest start {date_of(start[closest])}, "
              f"{margin[closest] * DAY_SECONDS:.1f} s", file=sys.stderr)
        lengths = np.diff(start)
        if np.any((lengths < 29) | (lengths > 32)):
            sys.exit(f"{rule}: a month that is not 29 to 32 days")
        starts[rule] = start

    if starts["odia"][0] != epoch_day(*FIRST_DAY):
        sys.exit(f"the first Odia month starts on {date_of(starts['odia'][0])}")
    digits = []
    for i in range(SOLAR_MONTHS):
        odia = starts["odia"][i]
        offsets = tuple(int(starts[r][i] - odia) for r in ("tamil", "malayalam", "bengali"))
        if offsets not in SOLAR_OFFSETS:
            sys.exit(f"starts {offsets} after Odia on {date_of(odia)}")
        length = int(starts["odia"][i + 1] - odia)
        digits.append(format((length - 29) * 4 + SOLAR_OFFSETS.index(offsets), "x"))
    for rule, start in starts.items():
        print(f"{rule}: {date_of(start[0])} to {date_of(start[-1] - 1)}", file=sys.stderr)
    return "".join(digits)


def main(folder):
    sky = Sky(folder)
    months, leaps = lunisolar(sky)
    solar_months = solar(sky)
    print(months)
    print(leaps)
    print(solar_months)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: uv run scripts/hindu-years.py <folder holding de440s.bsp>")
    main(sys.argv[1])

# /// script
# requires-python = ">=3.9"
# dependencies = ["skyfield==1.55", "jplephem==2.24", "numpy>=2.0.2"]
# ///
"""Computes Nepal's month tables of packages/gmt/src/internal/lunisolar/:
`bikramSambatMonths.ts` (BS 2000 to 2179, 1943-04-14 to 2123-04-15) and `nepalSambatMonths.ts`
(months from 2025-03-30 to 2028-10-18).

Usage: uv run scripts/nepal-years.py <folder holding de440s.bsp>

A development tool. Nothing imports it and CI does not run it. It prints the three table strings on
stdout, one line each (Bikram Sambat, Nepal Sambat months, Nepal Sambat leap months), and the near
ties on stderr.

Needs the JPL DE440 ephemeris, short version, which is not in this repository:
https://ssd.jpl.nasa.gov/ftp/eph/planets/bsp/de440s.bsp (32,726,016 bytes)
SHA-256 c1c7feeab882263fc493a9d5a5b2ddd71b54826cdf65d8d17a76126b260a49f2

No official text that states these rules was found: the committee that publishes Nepal's calendar
(Nepal Panchanga Nirnayak Vikas Samiti) names only the traditional solar-text method. The rules are
GMT's, from a public description of that method.

Sun and Moon: the Surya Siddhanta's, not modern positions. DE440 gives sunrise and sunset only.
- 1,577,917,828 civil days in a mahayuga; all mean longitudes are 0 at mean midnight at Ujjain,
  JD 588465.5 - 75.7683 / 360, UT.
- Sun: 4,320,000 revolutions in a mahayuga; apogee fixed at 77 deg 17'; epicycle
  14 deg - 20' x |sin a|.
- Moon: 57,753,336 revolutions; apogee 488,199 revolutions, at 90 deg at the epoch; epicycle
  32 deg - 20' x |sin a|.
- True longitude = mean - asin(epicycle / 360 deg x sin a), a = mean longitude - apogee, exact sine.
The 488,199 is the Moon's apogee "with bija" (the traditional correction) in Epigraphia Indica vol. 1,
Jacobi's date tables, note 40 (https://jainqq.org/pagetext/Epigraphia_Indica_Vol_01/032555/487). The
text's own value, 488,203, misses 5 of the 730 published days; 488,199 misses none.

Place and time: Kathmandu, 27.7172 N 85.3240 E. Sunrise and sunset are the Sun's upper limb at sea
level with 34' of refraction: its centre 50' below the horizon, from the Sun's geocentric position
(`lib/de440_sun.py`; the parallax is not applied). Civil days run midnight to midnight at UTC+5:30 to
the end of 1985 and UTC+5:45 since. Delta T is measured to 2025 and GMT's model from 2026.

Bikram Sambat: month i (0 is Vaishakh) of year y belongs to the moment the Sun's unwrapped true
longitude reaches 360 (y + 3044) + 30 i degrees. Day 1 is the civil day that holds the moment, except
that Shrawan (i = 3) starts the day before when the moment is before sunrise, and Magh (i = 9) the day
after when it is at or after sunset. The months of PUBLISHED then take the start of Nepal's published
calendar, one day from the rule.

Nepal Sambat: a civil day's lunar day is floor((Moon - Sun) / 12 deg) + 1 at sunrise. A month's first
day is the first whose sunrise falls after the new moon. The Sun's sign at that new moon names the
month: Mesha is Vachhala (month 7, Kachhala being month 1), then in order. When the next new moon falls
in the same sign, the month is the leap month, Anala. A sign with no new moon is a dropped month, for
which the rule has no name: the script stops. The first dropped month is in December 2028 and no
official source shows how Nepal names the months around it, so the table ends on 2028-10-18, the day
before the first of its two leap months.
"""

import sys

import numpy as np

sys.dont_write_bytecode = True  # no __pycache__ under scripts/, which other tools walk

from lib.de440_sun import DAY_SECONDS, load_de440, sun_events
from lib.lunisolar_years import DIGITS, UNIX_EPOCH_JD, civil_day, epoch_day, offset_from

CIVIL_DAYS = 1_577_917_828
EPOCH_JD = 588465.5 - 75.7683 / 360
SUN_REVOLUTIONS = 4_320_000
MOON_REVOLUTIONS = 57_753_336
APOGEE_REVOLUTIONS = 488_199
SUN_APOGEE = 77 + 17 / 60
MOON_APOGEE_AT_EPOCH = 90
SUN_EPICYCLE, MOON_EPICYCLE = 14, 32
EPICYCLE_SHRINK = 20 / 60
KATHMANDU = (27.7172, 85.3240)
SUN_ALTITUDE = -50 / 60
NEPAL = offset_from(5.5, ((1986, 1, 1), 5.5, 5.75))

FIRST_YEAR, LAST_YEAR = 2000, 2179
KALI_OFFSET = 3044  # Kali year = Bikram Sambat year + this
SHRAWAN, MAGH = 3, 9
# (year, month index): the published first day.
PUBLISHED = {
    (2024, 3): (1967, 7, 16),
    (2035, 1): (1978, 5, 14),
    (2035, 9): (1979, 1, 15),
    (2046, 10): (1990, 2, 12),
    (2051, 3): (1994, 7, 16),
    (2066, 11): (2010, 3, 14),
    (2073, 10): (2017, 2, 12),
}
MARGIN_LIMIT_MINUTES = 22
OFFICIAL_LAST_YEAR = 2083
# Month lengths, Vaishakh to Chaitra. The Government of Nepal's public holiday notices list every
# Saturday, which fixes each length; the last month of 2083 comes from the committee's almanac.
OFFICIAL_LENGTHS = {
    2080: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
    2081: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
    2082: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
    2083: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
}

# Nepal Sambat: the first stored month and the table's end.
NS_FIRST_DAY, NS_FIRST_YEAR, NS_LAST_YEAR = (2025, 3, 30), 1145, 1148
NS_FIRST_MONTH = 6  # Chaula
NS_MONTHS = 44
NS_AFTER = (2028, 10, 19)  # the first day after the table: a leap month


def mean_longitude(jd, revolutions):
    """The unwrapped mean longitude in degrees at a Julian Day (UT)."""
    return (jd - EPOCH_JD) * (revolutions * 360 / CIVIL_DAYS)


def true_longitude(mean, apogee, epicycle):
    sine = np.sin(np.radians(mean - apogee))
    size = epicycle - EPICYCLE_SHRINK * np.abs(sine)
    return mean - np.degrees(np.arcsin(size / 360 * sine))


def sun(jd):
    return true_longitude(mean_longitude(jd, SUN_REVOLUTIONS), SUN_APOGEE, SUN_EPICYCLE)


def moon(jd):
    apogee = MOON_APOGEE_AT_EPOCH + mean_longitude(jd, APOGEE_REVOLUTIONS)
    return true_longitude(mean_longitude(jd, MOON_REVOLUTIONS), apogee, MOON_EPICYCLE)


def elongation(jd):
    return moon(jd) - sun(jd)


def moments(longitude, targets, revolutions):
    """The Julian Days at which the unwrapped `longitude` reaches each of `targets` degrees;
    `revolutions` is its mean rate in a mahayuga."""
    rate = revolutions * 360 / CIVIL_DAYS
    jd = EPOCH_JD + targets / rate
    for _ in range(60):
        step = (longitude(jd) - targets) / rate
        jd = jd - step
        if np.max(np.abs(step)) * DAY_SECONDS < 1e-3:
            return jd
    sys.exit("a longitude did not converge")


def date_of(day):
    return str(np.datetime64(int(day), "D"))


def events(ts, eph, days):
    """Sunrise and sunset in Kathmandu on each day, as Julian Days (UT)."""
    both = sun_events(ts, eph, *KATHMANDU, SUN_ALTITUDE, days)
    return [tt - ts.delta_t_function(tt) / DAY_SECONDS for tt in both]


def bikram_sambat(ts, eph):
    """The packed years, and prints the margins of the published starts and the closest others."""
    count = (LAST_YEAR - FIRST_YEAR + 1) * 12
    index = np.arange(count + 1)  # one more, for the last month's end
    targets = 360.0 * (FIRST_YEAR + KALI_OFFSET) + 30.0 * index
    moment = moments(sun, targets, SUN_REVOLUTIONS)
    day = np.array([civil_day(jd, NEPAL) for jd in moment])
    rise, set_ = events(ts, eph, day)
    midnight = UNIX_EPOCH_JD + day - np.array([NEPAL(jd) for jd in moment]) / 24

    sign = index % 12
    start = day.copy()
    start[(sign == SHRAWAN) & (moment < rise)] -= 1
    start[(sign == MAGH) & (moment >= set_)] += 1
    # The minutes by which the moment would have to move for the rule to give the other day.
    margin = (moment - midnight) * 1440
    margin[sign == SHRAWAN] = ((moment - rise) * 1440)[sign == SHRAWAN]
    margin[sign == MAGH] = ((set_ - moment) * 1440)[sign == MAGH]

    published = []
    for (year, month), date in PUBLISHED.items():
        i = (year - FIRST_YEAR) * 12 + month
        difference = epoch_day(*date) - int(start[i])
        towards = 1 if month == MAGH else -1
        if difference != towards or not 0 <= margin[i] < MARGIN_LIMIT_MINUTES:
            sys.exit(f"published {year} month {month + 1}: {difference} days, {margin[i]:.1f} min")
        print(f"published {year} month {month + 1}: rule {date_of(start[i])}, "
              f"{margin[i]:.1f} min", file=sys.stderr)
        start[i] += difference
        published.append(i)

    # Every start within the limit of the moment that would move it, the closest first. A midnight
    # month has a midnight on each side; Shrawan has only its sunrise and Magh only its sunset.
    others = np.abs(margin)
    midnight_month = (sign != SHRAWAN) & (sign != MAGH)
    others[midnight_month] = np.minimum(others, 1440 - others)[midnight_month]
    near = others < MARGIN_LIMIT_MINUTES
    before = index < (OFFICIAL_LAST_YEAR - FIRST_YEAR + 1) * 12
    print(f"within {MARGIN_LIMIT_MINUTES} min: {int(np.sum(near & before))} starts to "
          f"{OFFICIAL_LAST_YEAR} ({len(published)} published), "
          f"{int(np.sum(near[:count] & ~before[:count]))} after", file=sys.stderr)
    others[published] = np.inf
    for i in np.argsort(others[:count])[:8]:
        print(f"closest {FIRST_YEAR + i // 12} month {i % 12 + 1}: {date_of(start[i])}, "
              f"{others[i]:.1f} min", file=sys.stderr)

    lengths = np.diff(start)
    if np.any((lengths < 29) | (lengths > 32)):
        sys.exit("a month that is not 29 to 32 days")
    years = lengths.reshape(-1, 12)
    totals = years.sum(axis=1)
    if np.any((totals < 365) | (totals > 366)):
        sys.exit("a year that is not 365 or 366 days")
    for year, official in OFFICIAL_LENGTHS.items():
        computed = [int(x) for x in years[year - FIRST_YEAR]]
        if computed != official:
            sys.exit(f"{year}: {computed}, not the official {official}")
    print(f"Bikram Sambat: {date_of(start[0])} to {date_of(start[-1] - 1)}, "
          f"{start[-1] - start[0]} days, {int(np.sum(totals == 366))} years of 366", file=sys.stderr)
    return "".join(
        format((int(a) - 29) * 4 + (int(b) - 29), "x") for a, b in lengths.reshape(-1, 2)
    )


def nepal_sambat(ts, eph):
    """The packed months and the leap digits, and prints the near ties."""
    first_day = epoch_day(*NS_FIRST_DAY)
    days = np.arange(first_day - 2, first_day + (NS_MONTHS + 8) * 30)
    rises, _ = events(ts, eph, days)
    elongations = elongation(rises)

    low = int(elongation(rises[0]) // 360)
    high = int(elongation(rises[-1]) // 360)
    targets = 360.0 * np.arange(low + 1, high + 1)
    moons = moments(elongation, targets, MOON_REVOLUTIONS - SUN_REVOLUTIONS)
    signs = (sun(moons) % 360 // 30).astype(int)
    starts = np.searchsorted(rises, moons, side="right")  # index of the first sunrise after each
    first = int(np.searchsorted(days[starts], first_day))
    if days[starts[first]] != first_day:
        sys.exit(f"the first month starts on {date_of(days[starts[first]])}")

    end = int(starts[first + NS_MONTHS])
    after = first + NS_MONTHS
    if days[end] != epoch_day(*NS_AFTER) or signs[after] != signs[after + 1]:
        sys.exit(f"the month after the table starts on {date_of(days[end])}")

    # Near ties: the time from each sunrise to the nearest change of lunar day.
    rate = (elongation(rises + 600 / DAY_SECONDS) - elongations) / 600
    margins = np.abs(elongations - np.round(elongations / 12) * 12) / rate / 60
    for i in range(int(starts[first]), end):
        if margins[i] < 5:
            print(f"lunar day {date_of(days[i])}: {margins[i]:.1f} min", file=sys.stderr)

    lunar_days = (elongations % 360 // 12).astype(int) + 1
    packed, leaps, year, leap_before = [], {}, NS_FIRST_YEAR, False
    for n in range(first, first + NS_MONTHS):
        step = (signs[n + 1] - signs[n]) % 12
        if step > 1:
            sys.exit(f"dropped month after {date_of(days[starts[n]])}")
        number = (signs[n] + 6) % 12 + 1
        if n == first and number != NS_FIRST_MONTH:
            sys.exit(f"the first month is month {number}")
        month = [int(x) for x in lunar_days[starts[n] : starts[n + 1]]]
        skipped = [x for x in range(1, 31) if x not in month]
        repeated = [x for x in range(1, 31) if month.count(x) == 2]
        if (
            len(month) not in (29, 30)
            or len(skipped) > 2
            or len(repeated) > 2
            or len(month) != 30 - len(skipped) + len(repeated)
            or month != sorted(month)
        ):
            sys.exit(f"bad month at {date_of(days[starts[n]])}: {month}")
        s1, s2 = (skipped + [0, 0])[:2]
        r1, r2 = (repeated + [0, 0])[:2]
        value = ((s1 * 31 + s2) * 31 + r1) * 31 + r2
        packed.append("".join(DIGITS[value // 36**i % 36] for i in range(3, -1, -1)))
        # A new year begins at the first month numbered 1, leap or not.
        if number == 1 and n > first and not leap_before:
            year += 1
        leap_before = step == 0
        if step == 0:
            leaps[year] = number
    if year != NS_LAST_YEAR:
        sys.exit(f"last year {year}")
    print(f"Nepal Sambat: {date_of(first_day)} to {date_of(days[end] - 1)}, "
          f"{days[end] - first_day} days, {len(leaps)} leap months", file=sys.stderr)
    digits = "".join(DIGITS[leaps.get(y, 0)] for y in range(NS_FIRST_YEAR, NS_LAST_YEAR + 1))
    return "".join(packed), digits


def main(folder):
    ts, eph = load_de440(folder)
    bikram = bikram_sambat(ts, eph)
    months, leaps = nepal_sambat(ts, eph)
    print(bikram)
    print(months)
    print(leaps)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("Usage: uv run scripts/nepal-years.py <folder holding de440s.bsp>")
    main(sys.argv[1])

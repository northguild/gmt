# US permanent daylight time: how fast a rule change reaches tz

Section 6 of [the CORE-90 research](../us-permanent-daylight-time.md). Checked on 11 December 2026.

## 6. How fast a rule change reaches tz

The IANA tz database is the international record of the world's clock rules. A government's
decision reaches a device in two steps. First a tz release has to model it. Then every copy of
the data that a device reads has to take that release in.

The tz maintainers ask for a year's notice. In `tz-link.html` they say: "any rule change should
be promulgated at least a year before it affects how clocks operate; otherwise, there is a good
chance that many clocks will be wrong due to delays in propagating updates". They also say:
"Updates may be batched with other updates and may take substantial time to reach end users after
a release. Older devices may no longer be supported and thus may never be updated, which means
they will continue to use out-of-date rules."

### 6.1 Decisions and tz releases

The table has one row for each change in tz `NEWS` from 2022 to 2026 whose government publication
could be opened. Each government is listed as a national peer, in order of the date it published
its decision.

- **Published** is the date of the first government publication that fixes the change and the
  day it applies. The publication is linked in the Source column.
- **Release date** is the calendar day in the `NEWS` header's own offset. Four headers fall on
  the next day in UTC:
  - 2022f: 2022-10-28 18:04:57 −07:00, which is 2022-10-29 in UTC
  - 2026b: 2026-04-22 23:06:43 −07:00, which is 2026-04-23 in UTC
  - 2026e: 2026-09-29 17:14:38 −07:00, which is 2026-09-30 in UTC
  - 2026f: 2026-10-27 23:16:49 −07:00, which is 2026-10-28 in UTC
- **Clocks first differ** is the local calendar day of the first clock change that the old rules
  predicted and the new rules do not (or the reverse).
- **Modelled on** says whether tz put the change on the date the government's text gives.
- **Later changes** says whether the zone changes its clocks again in the year after clocks first
  differ.

| Place                                         | Decision                                                                                                                                 | Published  | Source                                                                                                                                   | tz release | Release date | Clocks first differ | Zone                  | Modelled on                                                                                                                           | Later changes                                         |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------ | ------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Mexico (national): State of Chihuahua         | Ley de los Husos Horarios en los Estados Unidos Mexicanos, in force 2022-10-30. Chihuahua moves to UTC−6 all year.                       | 2022-10-28 | [Diario Oficial de la Federación, 2022-10-28](https://dof.gob.mx/nota_detalle.php?codigo=5670045&fecha=28/10/2022)                       | 2022f      | 2022-10-28   | 2022-10-30          | America/Chihuahua     | The date in the law: 2022-10-30 at 02:00                                                                                              | None                                                  |
| Mexico (national): most of the country        | The same law ends daylight time outside the US border areas.                                                                             | 2022-10-28 | [Diario Oficial de la Federación, 2022-10-28](https://dof.gob.mx/nota_detalle.php?codigo=5670045&fecha=28/10/2022)                       | 2022f      | 2022-10-28   | 2023-04-02          | America/Mexico_City   | The date in the law. Clocks still fell back on 2022-10-30; the first change that no longer happens is the spring change of 2023-04-02 | None                                                  |
| Mexico (national): Chihuahua border strip     | Decree amending article 5 of the same law: the strip follows US clock changes, in force the day after publication.                       | 2022-11-29 | [Diario Oficial de la Federación, 2022-11-29](https://dof.gob.mx/nota_detalle.php?codigo=5672650&fecha=29/11/2022)                       | 2022g      | 2022-11-29   | 2022-11-30          | America/Ciudad_Juarez | The date in the decree: 2022-11-30 at 00:00                                                                                           | Yes: seasonal changes resume on 2023-03-12 (US rules) |
| Kazakhstan (national)                         | Government Resolution No. 20 of 2024-01-19: the whole country on the 5th time zone (UTC+5), clocks back one hour at 00:00 on 2024-03-01. | 2024-01-19 | [Ministry of Trade and Integration, 2024-01-19](https://www.gov.kz/memleket/entities/mti/press/news/details/688998?lang=ru)              | 2024a      | 2024-02-01   | 2024-03-01          | Asia/Almaty           | The date in the resolution: 2024-03-01 at 00:00                                                                                       | None                                                  |
| Paraguay (national)                           | Ley N° 7354: UTC−3 all year, in force from the first Sunday of October 2024 (2024-10-06). Promulgated 2024-10-11.                        | 2024-10-14 | [Gaceta Oficial N° 204, 2024-10-14](https://www.gacetaoficial.gov.py/index/detalle_publicacion/89723)                                    | 2025a      | 2025-01-15   | 2025-03-23          | America/Asuncion      | Same offsets as the law. tz labels −03 as standard time from 2024-10-15, not 2024-10-06; only the `tm_isdst` flag differs             | None                                                  |
| Chile (national): Aysén Region                | Decreto N° 93 of 2025-03-11: the region stays on UTC−3 all year.                                                                         | 2025-03-20 | [Diario Oficial N° 44.104, 2025-03-20](https://www.diariooficial.interior.gob.cl/publicaciones/2025/03/20/44104/01/2624263.pdf)          | 2025b      | 2025-03-22   | 2025-04-06          | America/Coyhaique     | The publication date, 2025-03-20; the decree names no other date                                                                      | None                                                  |
| Canada (national peer): British Columbia      | Permanent UTC−7 after the change of 2026-03-08; clocks stay the same on 2026-11-01.                                                      | 2026-03-02 | [BC Gov News, 2026-03-02](https://news.gov.bc.ca/releases/2026AG0013-000209)                                                             | 2026b      | 2026-04-22   | 2026-11-01          | America/Vancouver     | Not the legal date. tz models 2026-11-01 at 02:00; `NEWS` gives the legal date as 2026-03-09                                          | None                                                  |
| Canada (national peer): Alberta               | Order in Council 204/2026 proclaims in force the section that makes the Official Time Act: UTC−6 all year.                               | 2026-06-18 | [Order in Council 204/2026](https://kings-printer.alberta.ca/Documents/Orders/Orders_in_Council/2026/2026_204.pdf)                       | 2026c      | 2026-07-08   | 2026-11-01          | America/Edmonton      | Not the legal date. tz models 2026-11-01 at 02:00; the legal date is 2026-06-18                                                       | None                                                  |
| Morocco (national)                            | Decree No. 2.26.530, adopted 2026-06-25: back to GMT at 02:00 on Sunday 2026-09-20, clocks set back 60 minutes.                          | 2026-06-29 | [Bulletin officiel N° 7521 (Arabic edition), 2026-06-29](https://www.sgg.gov.ma/BO/AR/3111/2026/BO_7521_Ar.pdf)                          | 2026c      | 2026-07-08   | 2026-09-20          | Africa/Casablanca     | The date in the decree: 2026-09-20 at 02:00                                                                                           | None                                                  |
| Canada (national peer): Northwest Territories | Northwest Territories Time Regulations, in force 2026-08-21.                                                                             | 2026-08-21 | [Government of the Northwest Territories, 2026-09-23](https://www.gov.nt.ca/en/newsroom/northwest-territories-ends-seasonal-time-change) | 2026d      | 2026-09-11   | 2026-11-01          | America/Inuvik        | Not the legal date. tz models 2026-11-01 at 02:00; the legal date is 2026-08-21                                                       | None                                                  |
| Canada (national peer): Manitoba              | Permanent daylight time; clocks do not change in November 2026.                                                                          | 2026-09-17 | [Manitoba news release, 2026-09-17](https://news.gov.mb.ca/news/?item=75397)                                                             | 2026e      | 2026-09-29   | 2026-11-01          | America/Winnipeg      | Not the legal date. tz models 2026-11-01 at 02:00; Order in Council 221/2026 of 2026-09-23 sets the legal date as 2026-10-31          | None                                                  |

Notes on the rows:

- **Mexico, border strip.** The same decree covers Ojinaga (America/Ojinaga). It stayed at
  UTC−6, so its clocks first differ on 2023-03-12, when US rules resume. The other border areas
  never stopped following US rules.
- **Kazakhstan.** The change also applies to Asia/Qostanay. The Prime Minister's site posted the
  resolution's text on 2024-01-20; the ministry's release of 2024-01-19 is the earlier publication.
- **Paraguay.** Under the old rules clocks would have gone back at 00:00 on 2025-03-23, repeating
  the last hour of 2025-03-22. That is why `NEWS` 2025a says the change "affects timestamps
  starting 2025-03-22". The law was published after release 2024b (2024-09-04), so 2025a is the
  first release after it.
- **Chile, Aysén.** Under the old rules clocks would have gone back at 24:00 on Saturday
  2025-04-05 (03:00 UTC on 2025-04-06).
- **British Columbia, Alberta, Northwest Territories and Manitoba.** For each, `NEWS` gives the
  legal date and then models the change at 2026-11-01 02:00. This is the temporary hack that
  2026b describes: it "works around a limitation in Unicode CLDR 48 (2025-10-29) and ICU 78
  (2025-10-30), and is planned to be removed after CLDR and ICU are fixed". Clocks show the same
  time either way until 2026-11-01. Only the label changes: daylight time until then, standard
  time after.
- **British Columbia.** The province's release says "Regulation will bring the amendments into
  effect after Sunday, March 8, 2026". The regulation's own text could not be found.
- **Northwest Territories.** The regulation's own text could not be opened: its link on
  justice.gov.nt.ca redirects to a page that returned an error on 2026-12-11. The in-force date
  comes from the government's release of 2026-09-23. tz gives the change to America/Inuvik; the
  rest of the territory uses America/Edmonton, which has the Alberta row's data.
- **Morocco.** The decree also applies to Africa/El_Aaiun.

**No row: Cuba (2026f).** `NEWS` 2026f says Cuba "will not fall back to -05 on 2026-11-01 and
instead plans to maintain -04 through 2027-11-07". The government's own text could not be opened.
The sites of the two ministries that announced it returned 403 or timed out, and the official
gazette returned 403. tz's own comment cites a news report. So this change has no row.

### 6.2 The copies a change must reach

A tz release is only the source. Each copy below is built from it, and a device shows the new
rules only when its own copy is updated. For the versions each runtime needs for the Canadian
changes, see the
[runtime-minimums card on the Canada 2026 clock-change checker](https://northguild.dev/gmt/check/canada-2026-clock-change/#canada-minimums-title).

| Copy                                    | Who ships it                                          | How a change reaches a device                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Primary link                                                                                                                                                                     |
| --------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The tz release                          | IANA, through the tz maintainers                      | "Many downstream timezone data distributors wait for a tzdb release before they produce an update to time zone behavior in consumer devices and software products. After a release, various parties must integrate, test, and roll out an update before end users see changes."                                                                                                                                                                                                                                                                                                                                                | [tz-link.html](https://data.iana.org/time-zones/tz-link.html)                                                                                                                    |
| ICU's `zoneinfo64` in browsers and Node | The ICU project (Unicode), then each browser and Node | "ICU derives its tz data from the IANA Time Zone Database. The ICU project publishes updated timezone resource data in response to IANA updates." The files are `zoneinfo64.res`, `windowsZones.res`, `timezoneTypes.res` and `metaZones.res`. A browser or Node build carries its own copy, so the change arrives with a new browser or Node release. Node builds with `full-icu` by default. Chromium's ICU copy says "As of Nov 2, 2026, the latest version is 2026f". Firefox's `intl/tzdata` took "TZDB 2026f" in a commit dated 2026-10-29.                                                                              | [ICU User Guide: Updating the Time Zone Data](https://unicode-org.github.io/icu/userguide/datetime/timezone/)                                                                    |
| Java's tzdata and the `TZUpdater` tool  | Oracle and the other JDK vendors                      | A JDK or JRE update release carries new tz data. Oracle says it "relies on the timezone data publicly available through IANA's Time Zone Database" and recommends the latest update release. Where that is not possible, `TZUpdater` patches an installed JDK or JRE; with no URL given it reads `https://www.iana.org/time-zones/repository/tzdata-latest.tar.gz`.                                                                                                                                                                                                                                                            | [TZUpdater README](https://www.oracle.com/java/technologies/javase/tzupdater-readme.html)                                                                                        |
| Windows' own time-zone registry         | Microsoft                                             | Windows keeps its own time-zone entries in the registry, not a tz copy. Microsoft "publishes updates through Windows Update (WU)" and asks governments for "ample notice (one year or more)". When the lead time is too short it publishes interim guidance on its DST blog. Example: British Columbia's change (decided 2026-03-02) reached Windows 11 25H2 and 24H2 in a preview update on 2026-09-22, and the other supported versions in the monthly security update of 2026-10-13. For the Northwest Territories, the government told residents that Windows "will not receive the time change update before November 1". | [Microsoft: Daylight saving time help and support](https://learn.microsoft.com/en-us/troubleshoot/windows-client/system-management-components/daylight-saving-time-help-support) |
| Operating-system tzdata packages        | Each OS vendor or distribution                        | The OS ships a compiled tz copy in its own package or system update, and programs that read the system zone files see the change only after that update. Debian, as one example, accepted `tzdata` 2026f into unstable on 2026-10-28 and into its stable update channels on 2026-10-29. For the Northwest Territories, the government said Android 11 or later and iOS 27 "will receive the update", and older devices "may require a manual update".                                                                                                                                                                          | [Debian package tracker: tzdata](https://tracker.debian.org/pkg/tzdata)                                                                                                          |

### 6.3 Sources

All links were opened on 2026-12-11 unless a line says otherwise.

International: IANA tz database

- <https://data.iana.org/time-zones/tz-link.html>, opened on 2026-12-11
- <https://data.iana.org/time-zones/tzdb/tz-link.html>, opened on 2026-12-11
- <https://data.iana.org/time-zones/tzdb/NEWS>, opened on 2026-12-11 (latest release 2026f)
- <https://data.iana.org/time-zones/tzdb/northamerica>, opened on 2026-12-11
- <https://data.iana.org/time-zones/tzdb/europe>, opened on 2026-12-11
- <https://data.iana.org/time-zones/tzdb/asia>, <https://data.iana.org/time-zones/tzdb/southamerica>
  and <https://data.iana.org/time-zones/tzdb/africa>, opened on 2026-12-11

National peers: decisions in 6.1

- Mexico: <https://dof.gob.mx/nota_detalle.php?codigo=5670045&fecha=28/10/2022> and
  <https://dof.gob.mx/nota_detalle.php?codigo=5672650&fecha=29/11/2022>, opened on 2026-12-11.
  The `www.` host fails its TLS handshake; the host without `www.` works.
- Kazakhstan: <https://www.gov.kz/memleket/entities/mti/press/news/details/688998?lang=ru> and
  <https://primeminister.kz/ru/decisions/19012024-20>, opened on 2026-12-11
- Paraguay: <https://www.gacetaoficial.gov.py/index/detalle_publicacion/89723>, opened on
  2026-12-11. The law is on page 2 of the issue's PDF (`/index/getDocumento/89725`, a scanned
  image inside a zip file).
- Chile: <https://www.diariooficial.interior.gob.cl/publicaciones/2025/03/20/44104/01/2624263.pdf>,
  opened on 2026-12-11
- British Columbia: <https://news.gov.bc.ca/releases/2026AG0013-000209>, opened on 2026-12-11
- Alberta: <https://kings-printer.alberta.ca/Documents/Orders/Orders_in_Council/2026/2026_204.pdf>,
  opened on 2026-12-11
- Morocco: <https://www.sgg.gov.ma/BO/AR/3111/2026/BO_7521_Ar.pdf>, opened on 2026-12-11 (the
  decree is on page 3768 of the bulletin)
- Northwest Territories:
  <https://www.gov.nt.ca/en/newsroom/northwest-territories-ends-seasonal-time-change> and
  <https://gnwt.ca/sport-recreation-and-tourism/living-nwt/northwest-territories-time>, opened on
  2026-12-11. The regulation's link,
  <https://www.justice.gov.nt.ca/en/files/legislation/interpretation/interpretation.r2.pdf>,
  redirects to <https://gnwt.ca/resources/legislation?justice=en>, which returned 502.
- Manitoba: <https://news.gov.mb.ca/news/?item=75397> and
  <https://oic.gov.mb.ca/OICDocs/2026/09/Municipal%20and%20Northern%20Relations.260923.%20Official%20Time%20Amendment%20Act.2212026.pdf>,
  opened on 2026-12-11, and the proclamation,
  <https://web2.gov.mb.ca/laws/statutes/proclamations/2023c4(2026-10-31).pdf>, opened on
  2026-12-11

Copies in 6.2

- ICU: <https://unicode-org.github.io/icu/userguide/datetime/timezone/>, opened on 2026-12-11
- Node: <https://nodejs.org/api/intl.html>, opened on 2026-12-11
- Chromium:
  <https://chromium.googlesource.com/chromium/deps/icu/+/refs/heads/main/README.chromium>, opened
  on 2026-12-11
- Firefox: <https://searchfox.org/firefox-main/source/intl/tzdata/GIT-INFO>, opened on 2026-12-11
- Java: <https://www.oracle.com/java/technologies/javase/tzupdater-readme.html>, opened on
  2026-12-11
- Windows:
  <https://learn.microsoft.com/en-us/troubleshoot/windows-client/system-management-components/daylight-saving-time-help-support>
  and
  <https://techcommunity.microsoft.com/blog/dstblog/british-columbia-2026-time-zone-update-available-now/4564507>,
  opened on 2026-12-11
- Debian: <https://tracker.debian.org/pkg/tzdata>, opened on 2026-12-11

Link check of the existing links in sections 1 to 3, all opened on 2026-12-11

- 1.1: the four tz files above all returned 200.
- PubMed pages return a bot check to automated clients. Each PubMed record below was read through
  NCBI's E-utilities, which return the same title and DOI.
- 1.2: <https://doi.org/10.1177/0748730419854197> resolves to journals.sagepub.com, which returns
  403 to automated clients. The DOI record and
  <https://pubmed.ncbi.nlm.nih.gov/31170882/> both confirm the title "Why Should We Abolish
  Daylight Saving Time?".
- 1.3: <https://doi.org/10.1007/s10654-026-01372-8> resolves to link.springer.com (200).
  <https://pubmed.ncbi.nlm.nih.gov/41721993/> lists the same DOI.
- 2.1: <https://transport.ec.europa.eu/transport-themes/summertime_en> and
  <https://oeil.europarl.europa.eu/oeil/en/procedure-file?reference=2018/0332(COD)> returned 200.
- 2.2: <https://esrs.eu/news/joint-statement-to-the-eu-commission-on-dst/> returns 403 to
  automated clients; its capture of 2026-05-16,
  <http://web.archive.org/web/20260516104601/https://esrs.eu/news/joint-statement-to-the-eu-commission-on-dst/>,
  returned 200.
  <https://esrs.eu/wp-content/uploads/2019/03/To_the_EU_Commission_on_DST.pdf> also returns 403
  to automated clients. The site's Cloudflare check ("Just a moment...") also stopped an
  automated browser, so both esrs.eu pages were read from their captures. The PDF's capture,
  <http://web.archive.org/web/20260905141144/https://esrs.eu/wp-content/uploads/2019/03/To_the_EU_Commission_on_DST.pdf>,
  returned 200.
- 3.1: <https://doi.org/10.5664/jcsm.8780> and <https://doi.org/10.5664/jcsm.10898> both resolve
  to link.springer.com (200).
- 3.2: <https://doi.org/10.1016/j.cub.2019.12.045> resolves to Elsevier's linking hub (200).
  <https://pubmed.ncbi.nlm.nih.gov/32008905/> lists the same DOI.
- 4: <https://www.congress.gov/crs-product/R45208> returns 403 to automated clients; its capture
  of 2026-07-26,
  <http://web.archive.org/web/20260726175637/https://www.congress.gov/crs-product/R45208>, and
  the report's own HTML,
  <https://www.congress.gov/crs_external_products/R/HTML/R45208.html>, returned 200.

No link failed: every 403 is a block on automated clients, and each page's capture or record
opens. So section 5 has no new row.

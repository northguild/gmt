/*
 * SPDX-License-Identifier: Unicode-3.0
 *
 * The year tables below are data from the ICU4X `icu_calendar` crate, module
 * `cal/east_asian_traditional` (`china_data.rs`, `korea_data.rs`, `qing_data.rs`):
 * https://github.com/unicode-org/icu4x/tree/icu%402.2.0/components/calendar/src/cal/east_asian_traditional
 * ICU4X release: `icu_calendar` 2.2.0; the three files are unchanged through 2.4.0. Packed as
 * fullcalendar/temporal-polyfill#132 (head commit e84032b) packs them, 5 base-36 digits a year.
 * They equal the tables native Temporal reads in Node v26.12.1 (V8). Window: 1900-2102.
 * Licence text and notice: packages/gmt/THIRD_PARTY_NOTICES.md.
 *
 * UNICODE LICENSE V3
 *
 * COPYRIGHT AND PERMISSION NOTICE
 *
 * Copyright © 2020-2024 Unicode, Inc.
 *
 * NOTICE TO USER: Carefully read the following legal agreement. BY DOWNLOADING, INSTALLING,
 * COPYING OR OTHERWISE USING DATA FILES, AND/OR SOFTWARE, YOU UNEQUIVOCALLY ACCEPT, AND AGREE TO
 * BE BOUND BY, ALL OF THE TERMS AND CONDITIONS OF THIS AGREEMENT. IF YOU DO NOT AGREE, DO NOT
 * DOWNLOAD, INSTALL, COPY, DISTRIBUTE OR USE THE DATA FILES OR SOFTWARE.
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy of data files and
 * any associated documentation (the "Data Files") or software and any associated documentation
 * (the "Software") to deal in the Data Files or Software without restriction, including without
 * limitation the rights to use, copy, modify, merge, publish, distribute, and/or sell copies of
 * the Data Files or Software, and to permit persons to whom the Data Files or Software are
 * furnished to do so, provided that either (a) this copyright and permission notice appear with
 * all copies of the Data Files or Software, or (b) this copyright and permission notice appear in
 * associated Documentation.
 *
 * THE DATA FILES AND SOFTWARE ARE PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A
 * PARTICULAR PURPOSE AND NONINFRINGEMENT OF THIRD PARTY RIGHTS. IN NO EVENT SHALL THE COPYRIGHT
 * HOLDER OR HOLDERS INCLUDED IN THIS NOTICE BE LIABLE FOR ANY CLAIM, OR ANY SPECIAL INDIRECT OR
 * CONSEQUENTIAL DAMAGES, OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS,
 * WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF OR IN
 * CONNECTION WITH THE USE OR PERFORMANCE OF THE DATA FILES OR SOFTWARE.
 *
 * Except as contained in this notice, the name of a copyright holder shall not be used in
 * advertising or otherwise to promote the sale, use or other dealings in these Data Files or
 * Software without prior written authorization of the copyright holder.
 */

/**
 * Each year is 5 base-36 digits packing three numbers:
 * - bits 0-12: month lengths, where a set bit means that month has 30 days
 * - bits 13-16: the ordinal of the leap month, or 0 if there is none
 * - bits 17-22: the days from ISO January 19 to New Year's Day
 */

/** The first year of `chinaYearData` and `koreaYearData`. */
export const MODERN_YEAR_DATA_START = 1912;
/** The first year of `qingYearData`. */
export const QING_YEAR_DATA_START = 1900;
/** The last year of the modern tables (1912 + 191 years - 1). */
export const LAST_TABLE_YEAR = 2102;

/** Chinese calendar, 1912-2102 (Purple Mountain Observatory data via ICU4X). */
export const chinaYearData =
  "2cc9x1emh70ktyj212251663v0btrd1sotl1236a2hz821k9b90qhcd26pue1brue0f1kl" +
  "1y9qs13esp0bxjm1pvv60w7c629hyj1emhj0ktkm213ru18zis0etvt1snk90z8nn2f5ar" +
  "1k7qj0nrdn23wrx1bsdm0hvth1yap013e4p093mb1pv2t0tm3x29hyu1emjx0nnai212nm" +
  "167qd0ewqy1vhvu0zclx2cc5z1k7rq0qkl123wt11bsnm0htb91ybad13d5606e1j1n1y3" +
  "0wfa229i0a1emp50nnma23wwi1678l0c8jv1so5n0zeln2calp1henh0qkq126qi11btzm" +
  "0hw6d1yazp15eml2hydy1n0dy0tcqd29iad1enc90np1u23xjm190rq0bzva1pv130zemu" +
  "2f3ve1hexh0qgnd26p8p1bslv0f1gr1vga310kt7092l61n0x60tnbp2ccdg1hft50kv4j" +
  "213md166250c6991pv3p0zl4a2f4cy1k9et0qo9626qfe1btsl0hulq1vgba10kvp092nm" +
  "1puc20tehx29icl1elor0ksd31yawb1663e0bzyu1sodl0zy362f5g21k8x10qnnv23wp7" +
  "18z3f0f4nv1vgdp10l0q093rm1pvo20wgth29jj91emhh0ktyl212gm13d110c0iy1sp1l" +
  "129oy2f6361k9ba0qkie23wpj18z860eymt1vgph13dc906efn1n15f0tm3v29hyj1btcr" +
  "0ku3e212lm167ad0c8qy1socq0zfrp2f5at1help0nrfx23ws51bsfe0ezl11vhyd13eiy" +
  "09ac51n2c60tmxa29hzq1emk50ku5u212vm167xh0f03u1pua30wjvb2cazv1hemz0nrh2" +
  "23wx61bsr60huzp1vhhh10kuj069az1n0rv0tjrv29i25";

/** Dangi calendar, 1912-2102 (KASI data via ICU4X). */
export const koreaYearData =
  "2cc9x1emh70ktjv213n118z8q0btrd1sofd122qa2hz0y1k9b90qhcd26pna1brud0f1kd" +
  "1y9qs13ell0bxci1pvv60w7c629hyf1emhj0ktkm213oa18zis0etux1snk90z8nn2f5ar" +
  "1k7qj0nrdn23wj11btka0koyc1yap013e4p093mb1pv2t0tm3v29hyl1emjx0nn8q2148i" +
  "190v80ewqx1vhvu0zfrp2f5au1k7rq0qkl123wt11bsnm0htb91ybad13eq20976e1n1y3" +
  "0wf9y29i0a1emop0nnma23w42166g50c8jv1so5n0ze7f2calp1henf0qkq126qi11btzm" +
  "0hvs51yazp15eml2hydy1n0dy0tfvx2cbf81en550nouq23xjm190rq0bzva1pv130ze7q" +
  "2f5ga1k82c0qf2h26p8p1bslv0f1gn1vga310kt7092l61n0iy0tnbp2ccdg1hft50kv4j" +
  "213md166250bzvh1pv3h0zl4a2f4cy1k9et0qhxm26qfe1bted0hulp1vgba10kvp092ne" +
  "1puc20tehx29jtx1hgei0nlhy1yavv1663e0bzyt1sodl0zy362f4nm1k8x10qmvf23wp7" +
  "18z3f0f4nv1vgbx10l0p093rm1pvo20wgth29jj91emh90ktyl2122e13d110c0ix1sp0p" +
  "129hu2f6361k9ba0qkie23wpj18z4m0eylx1vglx13etl097ki1n15f0tm3v29hyj1btcr" +
  "0ku3e212lm1679x0c8qx1socp0zfrn2f5at1help0nrfx23ws51bsfe0ezl11vhyd13eiy" +
  "099xx1n2c50tm3y29hzq1emk50ku5u212vm167xh0f39m1snd60wjvb2cckr1k7ru0nrh1" +
  "23wx51bsr60huw51vhgl10k0b06fmf1n0rv0tizf29i25";

/** The Qing-era table, 1900-1911, shared by both calendars. */
export const qingYearData =
  "0zf0y2f4nm1k9lx0t9oq26p1n1909n0humu1y9gq13e55092z61pufm0wa3p";

# Checks done by hand

Part of [index.md](index.md).

No canary reads these. The committee that fixes Nepal's calendars publishes its tables at
`https://npns.gov.np/` as page images, so a person compares them with GMT's tables.

| When the committee publishes | Compare | Then |
| --- | --- | --- |
| The almanac and Newar months of BS 2084 (from 2027-04-14) | GMT's predicted Bikram Sambat months and Nepal Sambat days | A difference becomes a published start or tithi, in a release |
| The Newar months of BS 2085 (2028-04-13 to spring 2029) | How the leap month from 2028-10-19 is named, and whether NS 1148 or 1149 has it | Extend the Nepal Sambat range and give 1148 its year fields, in a release |

Each Bikram Sambat year after these needs the first check again. The docs say only that the range
grows with a new release, with no date and no promise.

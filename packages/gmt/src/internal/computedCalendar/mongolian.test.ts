import { describeCalendarOracle } from "../../test/computedCalendar/oracle";
import { mongolianOracleCore } from "../../test/computedCalendar/mongolianCore";
import { MONGOLIAN_ROWS } from "../../test/computedCalendar/mongolianRows";

describeCalendarOracle("mongolian", {
  ...mongolianOracleCore,
  rows: MONGOLIAN_ROWS,
});

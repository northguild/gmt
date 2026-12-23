import { describeCalendarOracle } from "../../test/computedCalendar/oracle";
import { tibetanOracleCore } from "../../test/computedCalendar/tibetanCore";
import { TIBETAN_ROWS } from "../../test/computedCalendar/tibetanRows";

describeCalendarOracle("tibetan", { ...tibetanOracleCore, rows: TIBETAN_ROWS });

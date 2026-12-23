import {
  MONGOLIAN_CALENDAR,
  mongolianFieldsAt,
} from "../../internal/computedCalendar/mongolian";
import { kalacakraOracleCore } from "./kalacakraCore";

export const mongolianOracleCore = kalacakraOracleCore(
  MONGOLIAN_CALENDAR,
  mongolianFieldsAt,
  "1747-02-10",
);

import {
  TIBETAN_CALENDAR,
  tibetanFieldsAt,
} from "../../internal/computedCalendar/tibetan";
import { kalacakraOracleCore } from "./kalacakraCore";

export const tibetanOracleCore = kalacakraOracleCore(
  TIBETAN_CALENDAR,
  tibetanFieldsAt,
  "1447-01-26",
);

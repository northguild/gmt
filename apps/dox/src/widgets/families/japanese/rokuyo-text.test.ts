// @vitest-environment jsdom
import { expectNoAxeViolations } from "~/test/render-widget";
import { renderHtml } from "../../test-fixture";
import { rokuyoText } from "./rokuyo-text";

describe("rokuyoText", () => {
  it.each([undefined, true, "narrow" as const])(
    "reads the code then the written name (writtenOnly: %s)",
    async (writtenOnly) => {
      const { host } = renderHtml(rokuyoText("taian", { writtenOnly }));
      expect(host).toHaveTextContent("taian 大安");
      // oxlint-disable-next-line dox-test/no-implementation-assert -- the language is what a screen reader picks its voice by; no role or text shows it
      expect(host.querySelector("[lang=ja]")).toHaveTextContent("大安");
      await expectNoAxeViolations(host);
    },
  );
});

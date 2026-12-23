import { corpus } from "../generated/reference/corpus";
import { orderModules } from "./module-order";

const CALENDRICAL = [
  "armenian",
  "bahai",
  "burmese",
  "japanese-lunisolar",
  "julian",
  "revised-julian",
  "khmer-lunar",
  "lao-lunar",
  "maya",
  "thai-lunar",
  "vietnamese",
];

describe("orderModules", () => {
  it.each`
    given        | modules
    ${"sorted"}  | ${[...CALENDRICAL].sort()}
    ${"reverse"} | ${[...CALENDRICAL].sort().reverse()}
    ${"ordered"} | ${CALENDRICAL}
  `(
    "puts Revised Julian after Julian, the rest alphabetical, from $given input",
    ({ modules }) => {
      expect(orderModules("calendrical", modules)).toEqual(CALENDRICAL);
    },
  );

  it("leaves Revised Julian in its alphabetical place when there is no Julian", () => {
    expect(
      orderModules("calendrical", ["vietnamese", "revised-julian", "maya"]),
    ).toEqual(["maya", "revised-julian", "vietnamese"]);
  });

  it("keeps every other namespace of the corpus alphabetical", () => {
    const namespaces = new Set(corpus.map((e) => e.namespace));
    namespaces.delete("calendrical");
    for (const namespace of namespaces) {
      const modules = [
        ...new Set(
          corpus.filter((e) => e.namespace === namespace).map((e) => e.module),
        ),
      ];
      expect(orderModules(namespace, modules), namespace).toEqual(
        [...modules].sort((a, b) => a.localeCompare(b)),
      );
    }
  });
});

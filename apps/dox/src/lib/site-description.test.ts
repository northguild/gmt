import gmtPackage from "../../../../packages/gmt/package.json";
import { homeEntry } from "../../scripts/home-entry";

describe("the site's description", () => {
  it("is the package's npm description on the home page too", () => {
    expect(homeEntry().data.description).toBe(gmtPackage.description);
  });
});

import { GMT_MODULES } from "./gmt-modules";
import { loadMayaLib } from "./maya-lib";
import { WidgetLoadError } from "./widget-mount";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("loadMayaLib", () => {
  it("has the seven Maya functions and the three plain ones, against the built library", async () => {
    const lib = await loadMayaLib();
    expect(Object.keys(lib.maya).sort()).toEqual([
      "buildDateFromMayaCalendarRound",
      "buildDateFromMayaHaab",
      "buildDateFromMayaLongCount",
      "buildDateFromMayaTzolkin",
      "convertDateToMayaHaab",
      "convertDateToMayaLongCount",
      "convertDateToMayaTzolkin",
    ]);
    expect(Object.keys(lib.plain).sort()).toEqual([
      "addDate",
      "diffDate",
      "subtractDate",
    ]);
  });

  it("throws one WidgetLoadError when an import rejects", async () => {
    const reject = () => Promise.reject(new Error("offline"));
    vi.spyOn(GMT_MODULES, "calendrical/maya").mockImplementation(reject);
    vi.spyOn(GMT_MODULES, "plain/calculate").mockImplementation(reject);
    const error = await loadMayaLib().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(WidgetLoadError);
    expect((error as WidgetLoadError).cause).toBeInstanceOf(Error);
    expect(((error as WidgetLoadError).cause as Error).message).toBe("offline");
  });

  it("throws a WidgetLoadError when a name is missing", async () => {
    vi.spyOn(GMT_MODULES, "calendrical/maya").mockResolvedValue({});
    await expect(loadMayaLib()).rejects.toBeInstanceOf(WidgetLoadError);
  });
});

import { describe, expect, it } from "vitest";
import {
  formatIstDate,
  formatIstDateTime,
  formatIstTime,
  parseUtcDate,
} from "../src/utils/dateTime";

describe("IST 12-hour date/time formatting", () => {
  it("treats naive ISO strings from backend as UTC and converts accurately to 12h IST", () => {
    // 05:45 UTC == 11:15 am IST (exact +05:30 offset)
    const parsed = parseUtcDate("2026-12-06T05:45:48.301000");
    expect(parsed.toISOString()).toBe("2026-12-06T05:45:48.301Z");

    const formatted = formatIstDateTime("2026-12-06T05:45:48.301000");
    expect(formatted).toMatch(/6 Dec 2026/i);
    expect(formatted).toMatch(/11:15\s*am/i);
  });

  it("formats afternoon/evening timestamps strictly in 12-hour am/pm clock", () => {
    // 11:30 UTC == 05:00 pm IST
    const timeStr = formatIstTime("2026-12-06T11:30:00Z");
    expect(timeStr).toMatch(/05:00\s*pm/i);
    expect(timeStr).not.toMatch(/17:00/);

    const dateTimeStr = formatIstDateTime("2026-12-06T18:45:00+00:00");
    // 18:45 UTC == next day 00:15 am IST
    expect(dateTimeStr).toMatch(/7 Dec 2026/i);
    expect(dateTimeStr).toMatch(/12:15\s*am/i);
  });

  it("handles date rollover safely across UTC midnight", () => {
    // 20:00 UTC on Dec 6 == 01:30 am IST on Dec 7
    expect(formatIstDate("2026-12-06T20:00:00")).toMatch(/7 Dec 2026/i);
  });
});

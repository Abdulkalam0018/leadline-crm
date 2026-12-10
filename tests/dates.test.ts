import { describe, expect, it } from "vitest";
import { addDays, bucketFor, daysBetween, isIsoDate, relativeDay, todayIn } from "@/lib/dates";

describe("todayIn", () => {
  it("uses the user's time zone, not the server's", () => {
    const instant = new Date("2026-03-01T23:30:00Z");
    expect(todayIn("UTC", instant)).toBe("2026-03-01");
    expect(todayIn("Asia/Kolkata", instant)).toBe("2026-03-02"); // UTC+5:30
    expect(todayIn("America/Los_Angeles", instant)).toBe("2026-03-01");
  });
  it("falls back to UTC for an unknown zone", () => {
    expect(todayIn("Not/AZone", new Date("2026-03-01T23:30:00Z"))).toBe("2026-03-01");
  });
});

describe("isIsoDate", () => {
  it("accepts real dates only", () => {
    expect(isIsoDate("2026-02-28")).toBe(true);
    expect(isIsoDate("2028-02-29")).toBe(true);
    expect(isIsoDate("2026-02-29")).toBe(false);
    expect(isIsoDate("2026-13-01")).toBe(false);
    expect(isIsoDate("01/02/2026")).toBe(false);
    expect(isIsoDate("")).toBe(false);
  });
});

describe("date arithmetic", () => {
  it("adds days across month and year ends", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
  it("counts days between dates", () => {
    expect(daysBetween("2026-01-01", "2026-01-31")).toBe(30);
    expect(daysBetween("2026-01-31", "2026-01-01")).toBe(-30);
  });
});

describe("relativeDay and bucketFor", () => {
  const today = "2026-06-10";
  it("describes nearby days in words", () => {
    expect(relativeDay("2026-06-10", today)).toBe("today");
    expect(relativeDay("2026-06-11", today)).toBe("tomorrow");
    expect(relativeDay("2026-06-09", today)).toBe("yesterday");
    expect(relativeDay("2026-06-13", today)).toBe("in 3 days");
    expect(relativeDay("2026-06-05", today)).toBe("5 days ago");
    expect(relativeDay("2026-08-01", today)).toBe("1 Aug");
  });
  it("buckets follow-ups by due date", () => {
    expect(bucketFor("2026-06-01", today)).toBe("overdue");
    expect(bucketFor(today, today)).toBe("today");
    expect(bucketFor("2026-06-11", today)).toBe("upcoming");
  });
});

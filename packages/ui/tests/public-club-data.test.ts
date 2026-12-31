import { describe, expect, it } from "vitest";
import { defaultTimetable } from "@tti/domain";
import {
  calendarSubscriptionUrl,
  formatPublicPrice,
  parsePublicClub,
  publicOccurrences,
  publicWeeklyRows,
  type PublicClubData,
} from "../src/public-club-data";
it("rejects malformed shop variants before rendering the public catalogue", () => {
  expect(parsePublicClub({ ...fixture(), shop: { seller: null, products: [] } }).shop?.products).toEqual([]);
  expect(() => parsePublicClub({ ...fixture(), shop: { seller: null, products: [{ name: "Shirt", variants: undefined }] } })).toThrow();
});
const now = Date.parse("2027-01-01T18:30:00Z");
const fixture = (): PublicClubData => ({
  name: "Audit club",
  appUrl: "https://app.example.invalid",
  pages: [],
  plans: [],
  events: [],
  privacy: "",
  safeguarding: "",
  policy: "",
  closures: [],
  sessions: [],
  timetable: {
    ...defaultTimetable(),
    holidays: [
      { date: "2027-01-01", name: "New Year's Day", decision: "closed" },
    ],
  },
});
describe("current public club data", () => {
  it("keeps empty catalogues, zero fees and cents without a historical price fallback", () => {
    expect(parsePublicClub(fixture()).plans).toEqual([]);
    expect(formatPublicPrice(0)).toBe("€0.00");
    expect(formatPublicPrice(1950)).toBe("€19.50");
    const data = fixture();
    data.plans.push({
      id: "free",
      name: "Free",
      price: 0,
      months: 1,
      entitlement: "Trial",
    });
    expect(parsePublicClub(data).plans[0].price).toBe(0);
    expect(() =>
      parsePublicClub({
        ...data,
        plans: [{ ...data.plans[0], price: "1950" }],
      }),
    ).toThrow();
  });
  it("does not claim the holiday session is open and honours an explicit open decision", () => {
    const data = fixture();
    expect(
      publicOccurrences(data, now).find((s) => !s.cancelled)?.date,
    ).not.toBe("2027-01-01");
    expect(
      publicOccurrences(data, now).find((s) => s.date === "2027-01-01"),
    ).toMatchObject({ cancelled: true, closedReason: "New Year's Day" });
    data.timetable!.holidays[0].decision = "open";
    expect(publicOccurrences(data, now).find((s) => !s.cancelled)?.date).toBe(
      "2027-01-01",
    );
  });
  it("applies management retiming, weather closures and reopening under the same identity", () => {
    const data = fixture();
    data.timetable!.overrides.push({
      id: "later",
      date: "2027-01-03",
      weeklyId: "sun",
      action: "retime",
      start: "15:00",
      end: "17:00",
      title: null,
      venue: null,
      active: true,
    });
    let session = publicOccurrences(data, now).find(
      (s) => s.date === "2027-01-03",
    )!;
    expect(session.start).toBe(Date.parse("2027-01-03T15:00:00Z"));
    const id = session.id;
    data.closures.push({
      id: "weather",
      start: session.start,
      end: session.end,
      reason: "Weather closure",
    });
    session = publicOccurrences(data, now).find((s) => s.id === id)!;
    expect(session).toMatchObject({
      cancelled: true,
      closedReason: "Weather closure",
    });
    data.closures = [];
    expect(
      publicOccurrences(data, now).find((s) => s.id === id)?.cancelled,
    ).toBe(false);
  });
  it("shows changed weekly hours and manual sessions, excluding retired definitions", () => {
    const data = fixture();
    data.timetable!.weekly[0].start = "19:00";
    data.timetable!.weekly[1].active = false;
    expect(publicWeeklyRows(data, now)[0].time).toBe("19:00–20:00");
    expect(publicWeeklyRows(data, now).some((w) => w.day === "Wednesday")).toBe(
      false,
    );
    data.sessions.push({
      id: "camp",
      title: "Camp",
      date: "2027-01-02",
      start: now + 86400000,
      end: now + 90000000,
      venue: "Hall",
    });
    expect(publicOccurrences(data, now).some((s) => s.id === "camp")).toBe(
      true,
    );
  });
  it("rejects malformed or missing current data instead of presenting it as an empty timetable", () => {
    expect(() => parsePublicClub({})).toThrow();
    const data = fixture();
    expect(() =>
      parsePublicClub({
        ...data,
        timetable: { ...data.timetable, weekly: [{}] },
      }),
    ).toThrow();
    delete data.timetable;
    expect(publicOccurrences(parsePublicClub(data), now)).toEqual([]);
  });
  it("uses the stable public feed without secrets and rejects unsafe origins", () => {
    const club = "00000000-0000-4000-8000-000000000001";
    expect(calendarSubscriptionUrl("https://example.supabase.co", club)).toBe(
      `https://example.supabase.co/functions/v1/club-public?club=${club}&format=ics`,
    );
    for (const base of [
      undefined,
      "http://example.invalid",
      "https://user:pass@example.invalid",
      "javascript:alert(1)",
      "https://example.invalid/path",
    ])
      expect(calendarSubscriptionUrl(base, club)).toBeNull();
  });
});

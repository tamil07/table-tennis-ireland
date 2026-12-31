import { describe, expect, it } from "vitest";
import { openingHoursSpecifications, clubStructuredData } from "./structured-data";
import { websiteSessions } from "./sessions";

describe("opening-hours structured data", () => {
  it("uses all five visible weekly sessions with schema.org weekdays", () => {
    const result = openingHoursSpecifications(websiteSessions, []);
    expect(result).toHaveLength(5);
    expect(result).toContainEqual({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: "https://schema.org/Monday",
      opens: "18:00",
      closes: "20:00",
    });
    expect(result.map((item) => item.dayOfWeek)).toEqual([
      "https://schema.org/Monday",
      "https://schema.org/Wednesday",
      "https://schema.org/Thursday",
      "https://schema.org/Friday",
      "https://schema.org/Sunday",
    ]);
  });

  it("adds a one-day closure using an inclusive valid-through date", () => {
    const result = openingHoursSpecifications(websiteSessions, [
      {
        id: "christmas",
        start: Date.parse("2026-12-25T00:00:00Z"),
        end: Date.parse("2026-12-26T00:00:00Z"),
        reason: "Christmas Day",
      },
    ]);
    expect(result.at(-1)).toEqual({
      "@type": "OpeningHoursSpecification",
      opens: "00:00",
      closes: "00:00",
      validFrom: "2026-12-25",
      validThrough: "2026-12-25",
    });
  });

  it("adds a multi-day closure with its first and last visible days", () => {
    const result = openingHoursSpecifications(websiteSessions, [
      {
        id: "winter",
        start: Date.parse("2026-12-23T00:00:00Z"),
        end: Date.parse("2027-01-06T00:00:00Z"),
        reason: "Winter closure",
      },
    ]);
    expect(result.at(-1)).toMatchObject({
      validFrom: "2026-12-23",
      validThrough: "2027-01-05",
    });
  });
});

it("publishes current dated hours and a cancelled day instead of build-time weekly hours", () => {
  const result = clubStructuredData([], [], [{ date: "2027-01-03", start: Date.parse("2027-01-03T15:00:00Z"), end: Date.parse("2027-01-03T17:00:00Z") }, { date: "2027-01-04", start: Date.parse("2027-01-04T18:00:00Z"), end: Date.parse("2027-01-04T20:00:00Z"), cancelled: true }]);
  expect(result.openingHoursSpecification).toContainEqual({ "@type": "OpeningHoursSpecification", opens: "15:00", closes: "17:00", validFrom: "2027-01-03", validThrough: "2027-01-03" });
  expect(result.openingHoursSpecification).toContainEqual({ "@type": "OpeningHoursSpecification", opens: "00:00", closes: "00:00", validFrom: "2027-01-04", validThrough: "2027-01-04" });
});

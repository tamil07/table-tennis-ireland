import { describe, expect, it } from "vitest";
import { CALENDAR_EVENTS } from "./content/calendar";
import {
  eventJsonLd,
  eventSlug,
  uniqueEventSlugs,
} from "./event-detail";

describe("event detail helpers", () => {
  it("creates stable slugs from accents and punctuation", () => {
    expect(eventSlug("Córcaigh Open — U13 & Senior!")).toBe(
      "corcaigh-open-u13-and-senior",
    );
  });

  it("keeps colliding slugs unique in stable input order", () => {
    expect(uniqueEventSlugs(["Munster Open!", "Munster Open", "Münster Open"])).toEqual([
      "munster-open",
      "munster-open-2",
      "munster-open-3",
    ]);
  });

  it("builds complete Event JSON-LD with Dublin offsets", () => {
    const result = eventJsonLd(CALENDAR_EVENTS[0]);
    expect(result).toMatchObject({
      "@context": "https://schema.org",
      "@type": "Event",
      name: "2025 National Junior Classifications",
      startDate: "2025-09-13T09:00:00+01:00",
      endDate: "2025-09-13T17:30:00+01:00",
      eventStatus: "https://schema.org/EventScheduled",
      location: {
        "@type": "Place",
        name: "National Basketball Arena",
        address: { "@type": "PostalAddress", addressCountry: "IE" },
      },
      organizer: {
        "@type": "SportsClub",
        name: "Leeside Table Tennis Club",
      },
    });
  });
});

import type { CalendarEvent } from "./content/calendar";

export const SITE_ORIGIN =
  "https://table-tennis-ireland.ttclubsie.workers.dev";

export function eventSlug(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function uniqueEventSlugs(values: readonly string[]): string[] {
  const seen = new Map<string, number>();
  return values.map((value) => {
    const base = eventSlug(value) || "event";
    const next = (seen.get(base) ?? 0) + 1;
    seen.set(base, next);
    return next === 1 ? base : `${base}-${next}`;
  });
}

export const eventPath = (event: CalendarEvent) =>
  `/events/${eventSlug(event.id)}`;

const offsetDateTime = (instant: string) => {
  const date = new Date(instant);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Dublin",
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "longOffset",
  }).formatToParts(date);
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";
  const offset = get("timeZoneName").replace("GMT", "") || "+00:00";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}:${get("second")}${offset}`;
};

export function eventJsonLd(event: CalendarEvent) {
  const address = event.address ?? event.venue ?? "";
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    startDate: offsetDateTime(event.startUtc),
    ...(event.endUtc ? { endDate: offsetDateTime(event.endUtc) } : {}),
    description: event.description ?? event.title,
    url: `${SITE_ORIGIN}${eventPath(event)}`,
    eventStatus: event.cancelled
      ? "https://schema.org/EventCancelled"
      : "https://schema.org/EventScheduled",
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: {
      "@type": "Place",
      name: event.venue ?? "Venue to be confirmed",
      address: {
        "@type": "PostalAddress",
        streetAddress: address,
        addressCountry: "IE",
      },
    },
    organizer: {
      "@type": "SportsClub",
      name: "Leeside Table Tennis Club",
      url: SITE_ORIGIN,
    },
  };
}

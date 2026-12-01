import { useEffect } from "react";
import { bookingIcs } from "@tti/domain";
import { CALENDAR_EVENTS } from "./content/calendar";
import { eventJsonLd, eventPath, eventSlug, SITE_ORIGIN } from "./event-detail";
import { PageShell } from "./Pages";

const dateTime = (value: string) =>
  new Date(value).toLocaleString("en-IE", {
    timeZone: "Europe/Dublin",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

const setMeta = (
  selector: string,
  attributes: Record<string, string>,
  content?: string,
) => {
  let element = document.head.querySelector<HTMLElement>(selector);
  if (!element) {
    element = document.createElement(
      selector.startsWith("link") ? "link" : "meta",
    );
    document.head.append(element);
  }
  for (const [name, value] of Object.entries(attributes))
    element.setAttribute(name, value);
  if (content !== undefined) element.setAttribute("content", content);
  return element;
};

export function EventPage({ slug }: { slug: string }) {
  const event = CALENDAR_EVENTS.find(
    (candidate) => eventSlug(candidate.id) === slug,
  );

  useEffect(() => {
    const title = event
      ? `${event.title} · Leeside Table Tennis Club`
      : "Event not found · Leeside Table Tennis Club";
    const description =
      event?.description ??
      (event
        ? `${event.title} at ${event.venue ?? "Leeside Table Tennis Club"}.`
        : "The requested Leeside Table Tennis Club event was not found.");
    document.title = title;
    setMeta('meta[name="description"]', { name: "description" }, description);
    setMeta('link[rel="canonical"]', {
      rel: "canonical",
      href: event ? `${SITE_ORIGIN}${eventPath(event)}` : `${SITE_ORIGIN}/events`,
    });
    document.querySelector("#event-structured-data")?.remove();
    if (event) {
      const script = document.createElement("script");
      script.id = "event-structured-data";
      script.type = "application/ld+json";
      script.textContent = JSON.stringify(eventJsonLd(event));
      document.head.append(script);
    }
    return () => document.querySelector("#event-structured-data")?.remove();
  }, [event]);

  if (!event)
    return (
      <PageShell title="Event not found">
        <p>This event is not in the Leeside archive.</p>
        <p>
          <a href="/events">Back to the events list</a>
        </p>
      </PageShell>
    );

  const url = `${SITE_ORIGIN}${eventPath(event)}`;
  const text = `${event.title} · ${dateTime(event.startUtc)}`;
  const calendar = bookingIcs(
    {
      uid: `event-${event.id}@leeside.ie`,
      start: Date.parse(event.startUtc),
      end: Date.parse(event.endUtc ?? event.startUtc) + (event.endUtc ? 0 : 3_600_000),
      summary: event.title,
      location: [event.venue, event.address].filter(Boolean).join(", "),
      description: event.description ?? `Leeside event: ${url}`,
    },
    Date.now(),
  );

  return (
    <PageShell title={event.title}>
      <article className="event-detail">
        <p className="nr-meta">
          {dateTime(event.startUtc)}
          {event.endUtc ? ` – ${dateTime(event.endUtc)}` : ""}
          {event.cancelled ? " · Cancelled" : ""}
        </p>
        {event.venue && (
          <p>
            <strong>Venue:</strong> {event.venue}
            {event.address ? `, ${event.address}` : ""}
          </p>
        )}
        {event.description && <p>{event.description}</p>}
        {event.source && (
          <p>
            <a href={event.source} rel="noopener">
              Original event page
            </a>
          </p>
        )}
        <div className="event-actions" aria-label="Event actions">
          <a
            className="nr-button"
            href={`data:text/calendar;charset=utf-8,${encodeURIComponent(calendar)}`}
            download={`${eventSlug(event.title)}.ics`}
          >
            Add to calendar
          </a>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            WhatsApp
          </a>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Facebook
          </a>
          <a
            href={`https://x.com/intent/post?text=${encodeURIComponent(`${text} ${url}`)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            X
          </a>
        </div>
        <p>
          <a href="/events">Back to the events list</a>
        </p>
      </article>
    </PageShell>
  );
}

import { useMemo, useState } from "react";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import listPlugin from "@fullcalendar/list";
import {
  CALENDAR_EVENTS,
  dublinWall,
  type CalendarEvent,
} from "./content/calendar";
import { PageShell } from "./Pages";
import { addDays, pilotClubId } from "@tti/domain";
import { usePublishedClubStatus, publicOccurrences, calendarSubscriptionUrl, clubServicesEnabled } from "@tti/ui";
import { eventPath } from "./event-detail";

type Selected = {
  title: string;
  when: string;
  venue: string | null;
  description: string | null;
  source: string | null;
  cancelled: boolean;
};

const oneOffEvent = (e: CalendarEvent) => ({
  id: e.id,
  title: e.title,
  start: e.start,
  end: e.end ?? undefined,
  classNames: e.cancelled ? ["calendar-cancelled"] : ["calendar-event"],
  extendedProps: { venue: e.venue, description: e.description, source: e.source, cancelled: e.cancelled } as Record<string, unknown>,
});

export function CalendarPage() {
  const [selected, setSelected] = useState<Selected | null>(null);
  const { data, status } = usePublishedClubStatus();
  const events = useMemo(() => {
    const oneOffs = CALENDAR_EVENTS.map(oneOffEvent);
    if (status === "ready" && data?.timetable) {
      const { timetable, closures } = data;
      const today = dublinWall(Date.now()).slice(0, 10);
      const until = addDays(today, 60);
      const holidayNames = new Map(timetable.holidays.filter(h => h.decision !== "open").map(h => [h.date, h.name]));
      const training = publicOccurrences(data, Date.now()).map(occ => ({
        id: occ.id, title: occ.title, start: dublinWall(occ.start), end: dublinWall(occ.end),
        classNames: [occ.cancelled ? "calendar-cancelled" : "calendar-training"],
        extendedProps: { venue: occ.venue, description: occ.closedReason ?? "Club session", source: null, cancelled: Boolean(occ.cancelled) } as Record<string, unknown>,
      }));
      const holidayDays = [...holidayNames]
        .filter(([date]) => date >= today && date <= until)
        .map(([date, name]) => ({
          id: `holiday-${date}`,
          title: `Closed: ${name}`,
          start: date,
          end: addDays(date, 1),
          allDay: true,
          display: "background",
          classNames: ["calendar-closed"],
          extendedProps: { venue: null, description: null, source: null, cancelled: true } as Record<string, unknown>,
        }));
      const closureDays = closures.map((c) => ({
        id: `closure-${c.id}`,
        title: c.reason,
        start: dublinWall(c.start),
        end: dublinWall(c.end),
        display: "background",
        classNames: ["calendar-closed"],
        extendedProps: { venue: null, description: null, source: null, cancelled: true } as Record<string, unknown>,
      }));
      return [...training, ...holidayDays, ...closureDays, ...oneOffs];
    }
    // Imported history is retained; unavailable current hours are never invented.
    return oneOffs;
  }, [data, status]);

  const narrow = typeof window !== "undefined" && window.matchMedia("(max-width: 640px)").matches;
  const feedUrl = clubServicesEnabled ? calendarSubscriptionUrl(import.meta.env.VITE_SUPABASE_URL, pilotClubId) : null;

  return (
    <PageShell title="Club calendar">
      <p>
        Weekly training, club events and closures. The next sixty days of training use the same timetable and closures as booking. A subscription receives changes when your calendar app refreshes.
      </p>
      {(status !== "ready" || !data?.timetable) && <p className="source-note" role="status">{status === "loading" ? "Loading current training and closures…" : "Current training and closures are unavailable. Imported event history is shown; check with the club before travelling."}</p>}
      <section id="subscribe" className="calendar-subscribe" aria-labelledby="subscribe-heading">
        <h2 id="subscribe-heading">Add to your calendar</h2>
        {feedUrl ? <>
          <ul className="calendar-links">
            <li><a href={feedUrl.replace(/^https:/, "webcal:")}>iPhone, iPad and Mac: subscribe</a></li>
            <li><a href={`https://calendar.google.com/calendar/r?cid=${encodeURIComponent(feedUrl)}`} rel="noopener">Google Calendar: add by URL</a></li>
            <li><a href={feedUrl}>Open or download a current calendar snapshot (.ics)</a></li>
          </ul>
          <p className="source-note">Subscription address: <code style={{ overflowWrap: "anywhere" }}>{feedUrl}</code>. Android: add this address in Google Calendar under “From URL”. A downloaded file does not keep itself updated.</p>
          <p className="source-note">Calendar apps control refresh timing. Check this website or the app for urgent weather, tournament or emergency closures. If you subscribed to /leeside-calendar.ics previously, remove that old static subscription and add this current address to avoid duplicates.</p>
        </> : <p role="status">The live calendar subscription is not configured in this preview.</p>}
      </section>
      <section aria-label="Calendar" className="club-calendar">
        <FullCalendar
          plugins={[dayGridPlugin, listPlugin]}
          initialView={narrow ? "listMonth" : "dayGridMonth"}
          headerToolbar={{ left: "prev,next today", center: "title", right: "dayGridMonth,listMonth" }}
          buttonText={{ today: "Today", dayGridMonth: "Month", listMonth: "List" }}
          locale="en-gb"
          firstDay={1}
          height="auto"
          events={events}
          displayEventTime={narrow}
          eventTimeFormat={{ hour: "2-digit", minute: "2-digit", hour12: false }}
          noEventsContent="No events in this view"
          eventClick={(info) => {
            if (info.event.display === "background") return;
            const oneOff = CALENDAR_EVENTS.find((event) => event.id === info.event.id);
            if (oneOff) {
              window.location.assign(eventPath(oneOff));
              return;
            }
            const p = info.event.extendedProps;
            const start = info.event.start;
            setSelected({
              title: info.event.title,
              when: start ? start.toLocaleString("en-IE", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }) : "",
              venue: (p.venue as string | null) ?? null,
              description: (p.description as string | null) ?? null,
              source: (p.source as string | null) ?? null,
              cancelled: Boolean(p.cancelled),
            });
          }}
        />
      </section>
      {selected && (
        <section aria-live="polite" className="card calendar-detail">
          <h2>{selected.title}{selected.cancelled ? " (cancelled)" : ""}</h2>
          <p>{selected.when}</p>
          {selected.venue && <p>{selected.venue}</p>}
          {selected.description && <p>{selected.description}</p>}
          <button type="button" onClick={() => setSelected(null)}>Close</button>
        </section>
      )}
    </PageShell>
  );
}

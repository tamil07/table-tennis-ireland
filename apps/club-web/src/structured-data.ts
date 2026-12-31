import type { SessionSummary } from "@tti/domain";

export type PublicClosure = {
  id: string;
  start: number;
  end: number;
  reason: string;
};

type OpeningHoursSpecification = {
  "@type": "OpeningHoursSpecification";
  dayOfWeek?: string;
  opens: string;
  closes: string;
  validFrom?: string;
  validThrough?: string;
};

const dublinDate = (time: number) => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Dublin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(time);
  const part = (type: string) =>
    parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
};

export function openingHoursSpecifications(
  sessions: readonly Pick<SessionSummary, "day" | "time">[],
  closures: readonly PublicClosure[],
): OpeningHoursSpecification[] {
  const weekly = sessions.map((session) => {
    const [opens, closes] = session.time.split("–");
    return {
      "@type": "OpeningHoursSpecification" as const,
      dayOfWeek: `https://schema.org/${session.day}`,
      opens,
      closes,
    };
  });
  const closed = closures.map((closure) => ({
    "@type": "OpeningHoursSpecification" as const,
    opens: "00:00",
    closes: "00:00",
    validFrom: dublinDate(closure.start),
    validThrough: dublinDate(closure.end - 1),
  }));
  return [...weekly, ...closed];
}

export function clubStructuredData(
  sessions: readonly Pick<SessionSummary, "day" | "time">[],
  closures: readonly PublicClosure[],
  occurrences?: readonly { date: string; start: number; end: number; cancelled?: boolean }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "SportsClub",
    name: "Leeside Table Tennis Club",
    sport: "Table tennis",
    url: "https://table-tennis-ireland.ttclubsie.workers.dev",
    email: "leesidettie@gmail.com",
    telephone: "+353838307259",
    sameAs: [
      "https://www.facebook.com/people/Leeside-Table-Tennis-Club/100069763473060/",
    ],
    address: {
      "@type": "PostalAddress",
      streetAddress:
        "James Kenneally Sports Hall, Hollyhill Lane, Gurranabraher",
      addressLocality: "Cork",
      postalCode: "T23 W880",
      addressCountry: "IE",
    },
    openingHoursSpecification: occurrences ? occurrences.filter(s => !s.cancelled || !occurrences.some(other => other.date === s.date && !other.cancelled)).map(s => ({ "@type": "OpeningHoursSpecification", opens: s.cancelled ? "00:00" : new Date(s.start).toLocaleTimeString("en-GB", { timeZone: "Europe/Dublin", hour: "2-digit", minute: "2-digit", hour12: false }), closes: s.cancelled ? "00:00" : new Date(s.end).toLocaleTimeString("en-GB", { timeZone: "Europe/Dublin", hour: "2-digit", minute: "2-digit", hour12: false }), validFrom: s.date, validThrough: s.date })) : openingHoursSpecifications(sessions, closures),
  };
}

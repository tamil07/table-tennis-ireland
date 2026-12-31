import {
  addDays,
  generateSessions,
  DAY_NAMES,
  type Timetable,
  type WeeklyDefinition,
  type DateOverride,
} from "@tti/domain";

export type PublicSession = {
  id: string;
  title: string;
  date: string;
  start: number;
  end: number;
  venue: string | null;
  cancelled?: boolean;
  closedReason?: string | null;
};
export type PublicClubData = {
  shop?: import("@tti/domain").ShopCatalogue;
  name: string;
  appUrl: string;
  memberAppUrl?: string | null;
  features?: Record<string, boolean>;
  tableBookingsEnabled?: boolean;
  pages: { id: string; title: string; body: string; event: string }[];
  plans: {
    id: string;
    name: string;
    price: number;
    months: number;
    entitlement: string;
  }[];
  events: { id: string; title: string; date: string; status: string }[];
  privacy: string;
  safeguarding: string;
  policy: string;
  closures: { id: string; start: number; end: number; reason: string }[];
  sessions: PublicSession[];
  timetable?: {
    weekly: WeeklyDefinition[];
    overrides: Omit<DateOverride, "reason">[];
    holidays: {
      date: string;
      name: string;
      decision: "pending" | "closed" | "open";
    }[];
  };
};
const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const text = (v: unknown): v is string => typeof v === "string";
const finite = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);
const date = (v: unknown) =>
  text(v) &&
  /^\d{4}-\d{2}-\d{2}$/.test(v) &&
  Number.isFinite(Date.parse(v)) &&
  new Date(v).toISOString().slice(0, 10) === v;
const clock = (v: unknown) => text(v) && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const list = (v: unknown, valid: (item: Record<string, unknown>) => boolean) =>
  Array.isArray(v) && v.every((item) => object(item) && valid(item));
/** Validate public operational data before it can replace the last view. Never invent missing current values. */
export function parsePublicClub(value: unknown): PublicClubData {
  if (
    !object(value) ||
    !text(value.name) ||
    !text(value.appUrl) ||
    (value.features !== undefined &&
      (!object(value.features) ||
        !Object.values(value.features).every((v) => typeof v === "boolean"))) ||
    !list(
      value.pages,
      (p) => text(p.id) && text(p.title) && text(p.body) && text(p.event),
    ) ||
    !list(
      value.plans,
      (p) =>
        text(p.id) &&
        text(p.name) &&
        Number.isSafeInteger(p.price) &&
        Number(p.price) >= 0 &&
        Number.isInteger(p.months) &&
        Number(p.months) > 0 &&
        text(p.entitlement),
    ) ||
    !list(
      value.events,
      (e) => text(e.id) && text(e.title) && text(e.date) && text(e.status),
    ) ||
    ![value.privacy, value.safeguarding, value.policy].every(text) ||
    !list(
      value.closures,
      (c) =>
        text(c.id) &&
        finite(c.start) &&
        finite(c.end) &&
        c.end > c.start &&
        text(c.reason),
    ) ||
    !list(
      value.sessions,
      (s) =>
        text(s.id) &&
        text(s.title) &&
        date(s.date) &&
        finite(s.start) &&
        finite(s.end) &&
        s.end > s.start &&
        (s.venue === null || text(s.venue)) &&
        (s.cancelled === undefined || typeof s.cancelled === "boolean") &&
        (s.closedReason === undefined ||
          s.closedReason === null ||
          text(s.closedReason)),
    )
  )
    throw new Error("Current club information has an unsupported format.");
  if (value.shop !== undefined) {
    const shop = value.shop;
    const nonnegative = (n: unknown) => Number.isSafeInteger(n) && Number(n) >= 0;
    if (!object(shop) || (shop.seller !== null && (!object(shop.seller) || !["sellerName", "email", "phone", "address", "collection", "terms", "returns"].every(k => text((shop.seller as Record<string, unknown>)[k])) || !nonnegative(shop.seller.revision))) || !list(shop.products, p => text(p.id) && text(p.name) && text(p.description) && text(p.material) && ["apparel", "equipment"].includes(String(p.category)) && typeof p.allowName === "boolean" && typeof p.allowNumber === "boolean" && nonnegative(p.printingPrice) && Array.isArray(p.imageIds) && p.imageIds.every(text) && list(p.variants, v => [v.id, v.label, v.size, v.colour].every(text) && nonnegative(v.price) && nonnegative(v.available)))) throw new Error("Current club shop has an unsupported format.");
  }
  if (value.timetable !== undefined) {
    const t = value.timetable;
    if (
      !object(t) ||
      !list(
        t.weekly,
        (w) =>
          text(w.id) &&
          Number.isInteger(w.day) &&
          Number(w.day) >= 0 &&
          Number(w.day) <= 6 &&
          [w.start, w.end].every(
            (v) => text(v) && /^([01]\d|2[0-3]):[0-5]\d$/.test(v),
          ) &&
          text(w.title) &&
          text(w.venue) &&
          text(w.audience) &&
          date(w.from) &&
          (w.until === null || date(w.until)) &&
          typeof w.active === "boolean" &&
          finite(w.capacity) &&
          w.capacity > 0 &&
          finite(w.tables) &&
          w.tables > 0,
      ) ||
      !list(
        t.overrides,
        (o) =>
          text(o.id) &&
          date(o.date) &&
          (o.weeklyId === null || text(o.weeklyId)) &&
          ["retime", "cancel", "extra"].includes(String(o.action)) &&
          typeof o.active === "boolean" &&
          [o.start, o.end].every(
            (v) =>
              v === null || (text(v) && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)),
          ) &&
          (o.action === "cancel" || (clock(o.start) && clock(o.end))) &&
          (o.action !== "extra" || (text(o.title) && text(o.venue))),
      ) ||
      !list(
        t.holidays,
        (h) =>
          date(h.date) &&
          text(h.name) &&
          ["pending", "closed", "open"].includes(String(h.decision)),
      )
    )
      throw new Error("Current timetable has an unsupported format.");
  }
  return value as unknown as PublicClubData;
}
export function publicDay(time: number) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Europe/Dublin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(time);
  return ["year", "month", "day"]
    .map((t) => parts.find((p) => p.type === t)!.value)
    .join("-");
}
export function publicOccurrences(
  data: PublicClubData,
  now: number,
): PublicSession[] {
  if (!data.timetable) return [];
  const from = publicDay(now);
  const timetable: Timetable = {
    weekly: data.timetable.weekly,
    overrides: data.timetable.overrides.map((o) => ({ ...o, reason: "" })),
  };
  const entries = new Map(
    generateSessions(timetable, from, addDays(from, 60)).map((s) => [
      s.id,
      {
        id: s.id,
        title: s.title,
        date: s.date,
        start: s.start,
        end: s.end,
        venue: s.venue,
        cancelled: s.cancelledByOverride,
      } as PublicSession,
    ]),
  );
  for (const session of data.sessions) entries.set(session.id, session);
  return [...entries.values()]
    .map((s) => {
      const closure = data.closures.find(
        (c) => c.start < s.end && c.end > s.start,
      );
      const holiday = data.timetable!.holidays.find(
        (h) => h.date === s.date && h.decision !== "open",
      );
      const closedReason =
        s.closedReason ||
        (closure
          ? closure.reason
          : holiday
            ? holiday.name
            : s.cancelled
              ? "Cancelled for this date"
              : null);
      return {
        ...s,
        cancelled: Boolean(s.cancelled || closure || holiday),
        closedReason,
      };
    })
    .filter((s) => s.end > now)
    .sort((a, b) => a.start - b.start || a.id.localeCompare(b.id));
}
export function publicWeeklyRows(data: PublicClubData, now: number) {
  const today = publicDay(now);
  return (data.timetable?.weekly ?? [])
    .filter(
      (w) => w.active && w.from <= today && (!w.until || w.until >= today),
    )
    .sort(
      (a, b) =>
        ((a.day + 6) % 7) - ((b.day + 6) % 7) || a.start.localeCompare(b.start),
    )
    .map((w) => ({
      id: w.id,
      title: w.title,
      day: DAY_NAMES[w.day],
      time: `${w.start}–${w.end}`,
      audience: w.audience,
      venue: w.venue,
    }));
}
export const formatPublicPrice = (cents: number) =>
  new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" }).format(
    cents / 100,
  );
export function calendarSubscriptionUrl(
  base: string | undefined,
  club: string,
): string | null {
  try {
    const url = new URL(base ?? "");
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash ||
      !/^[a-f0-9-]{36}$/.test(club)
    )
      return null;
    url.pathname = "/functions/v1/club-public";
    url.search = new URLSearchParams({ club, format: "ics" }).toString();
    return url.href;
  } catch {
    return null;
  }
}

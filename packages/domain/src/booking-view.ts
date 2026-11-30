import type { ClubState } from "./operations";
import {
  CHECK_IN_GRACE_MINUTES,
  initialTables,
  occupiesPlace,
  OPEN_DAYS_AHEAD,
} from "./session-booking";
import type {
  BookingBoard,
  PlaceRequest,
  PracticeSession,
  TableUse,
} from "./session-booking";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export type BookingWindow = {
  state: "not_open" | "open" | "walk_in" | "ended" | "closed";
  opensAt?: number;
  reason?: string;
};

type ViewSession = PracticeSession & {
  cancelled?: boolean;
  closedReason?: string;
};

export function bookingWindow(
  session: ViewSession,
  now: number,
): BookingWindow {
  if (session.cancelled)
    return {
      state: "closed",
      reason: session.closedReason,
    };
  const opensAt = session.start - OPEN_DAYS_AHEAD * DAY;
  if (now < opensAt) return { state: "not_open", opensAt };
  if (now < session.start) return { state: "open" };
  if (now < session.end) return { state: "walk_in" };
  return { state: "ended" };
}

export type SessionSeat = {
  place: 0 | 1;
  request?: PlaceRequest;
};

export type SessionTable = {
  id: number;
  use: TableUse;
  seats: [SessionSeat, SessionSeat];
};

export function sessionSeats(
  board: BookingBoard,
  session: PracticeSession,
  now: number,
): { tables: SessionTable[]; free: number; total: number } {
  const tables = (board.tables[session.id] ?? initialTables()).map((table) => {
    const seat = (place: 0 | 1): SessionSeat => ({
      place,
      request: board.requests.find(
        (request) =>
          request.sessionId === session.id &&
          request.tableId === table.id &&
          request.place === place &&
          occupiesPlace(request, now),
      ),
    });
    return {
      ...table,
      seats: [seat(0), seat(1)] as [SessionSeat, SessionSeat],
    };
  });
  const reservable = tables.filter((table) => table.use === "reservable");
  return {
    tables,
    free: reservable.reduce(
      (count, table) =>
        count + table.seats.filter((seat) => !seat.request).length,
      0,
    ),
    total: reservable.length * 2,
  };
}

export type BookingActions = {
  cancel: boolean;
  cancelBy?: number;
  cancelClosedReason?: string;
  checkIn: boolean;
  checkInOpensAt?: number;
  accept: boolean;
  decline: boolean;
  offerEndsAt?: number;
  release: boolean;
  releaseFrom?: number;
  move: boolean;
};

export function allowedActions(
  request: PlaceRequest,
  session: PracticeSession,
  viewer: { staff: boolean; mine: boolean },
  now: number,
  cancelHours: number,
): BookingActions {
  const offered =
    request.status === "offered" && request.holdUntil > now;
  const waiting = request.status === "waiting" && now < session.start;
  const active =
    request.status === "confirmed" || offered || waiting;
  const cancelBy =
    request.status === "confirmed"
      ? session.start - cancelHours * HOUR
      : undefined;
  const cancellationOpen =
    request.status !== "confirmed" || now <= (cancelBy ?? 0);
  const canCancel =
    active && (viewer.staff || (viewer.mine && cancellationOpen));
  const checkInOpensAt = session.start - HOUR;
  const releaseFrom =
    session.start + CHECK_IN_GRACE_MINUTES * MINUTE;
  const checkInCandidate =
    request.status === "confirmed" && !request.checkedInAt;
  const releaseCandidate =
    viewer.staff &&
    request.status === "confirmed" &&
    !request.checkedInAt;

  return {
    cancel: canCancel,
    cancelBy,
    cancelClosedReason:
      active &&
      viewer.mine &&
      !viewer.staff &&
      request.status === "confirmed" &&
      !cancellationOpen
        ? "Cancellation closed — ask a maintainer"
        : undefined,
    checkIn:
      checkInCandidate &&
      (viewer.staff || viewer.mine) &&
      now >= checkInOpensAt &&
      now <= session.end,
    checkInOpensAt:
      checkInCandidate && now < checkInOpensAt
        ? checkInOpensAt
        : undefined,
    accept: offered && viewer.mine && now < session.start,
    decline: offered && viewer.mine,
    offerEndsAt: offered ? request.holdUntil : undefined,
    release: releaseCandidate && now >= releaseFrom,
    releaseFrom:
      releaseCandidate && now < releaseFrom ? releaseFrom : undefined,
    move:
      viewer.staff &&
      request.status === "confirmed" &&
      now < session.end,
  };
}

export function myBookings(
  state: ClubState,
  familyIds: string[],
  now: number,
): { request: PlaceRequest; session: ClubState["sessions"][number] }[] {
  const family = new Set(familyIds);
  return state.board.requests
    .filter(
      (request) =>
        family.has(request.playerId) &&
        ["confirmed", "offered", "waiting"].includes(request.status),
    )
    .flatMap((request) => {
      const session = state.sessions.find(
        (candidate) =>
          candidate.id === request.sessionId && candidate.end > now,
      );
      return session ? [{ request, session }] : [];
    })
    .sort(
      (left, right) =>
        left.session.start - right.session.start ||
        left.request.createdAt - right.request.createdAt,
    );
}

export function waitingPosition(
  board: BookingBoard,
  sessionId: string,
  requestId: string,
): number | undefined {
  const requests = board.requests
    .filter(
      (request) =>
        request.sessionId === sessionId && request.status === "waiting",
    )
    .sort((left, right) => left.createdAt - right.createdAt);
  const index = requests.findIndex((request) => request.id === requestId);
  return index < 0 ? undefined : index + 1;
}

const calendarText = (value: string) =>
  value
    .replaceAll("\\", "\\\\")
    .replaceAll("\r", "")
    .replaceAll("\n", "\\n")
    .replaceAll(";", "\\;")
    .replaceAll(",", "\\,");

const calendarStamp = (time: number) =>
  new Date(time)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");

const octets = (value: string) => new TextEncoder().encode(value).length;

const foldCalendarLine = (line: string) => {
  if (octets(line) <= 75) return line;
  const parts: string[] = [];
  let part = "";
  let limit = 75;
  for (const character of line) {
    if (part && octets(part + character) > limit) {
      parts.push(part);
      part = character;
      limit = 74;
    } else part += character;
  }
  parts.push(part);
  return parts.join("\r\n ");
};

export function bookingIcs(
  event: {
    uid: string;
    start: number;
    end: number;
    summary: string;
    location: string;
    description: string;
  },
  now: number,
): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//TT Clubs Ireland//Table booking//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${calendarText(event.uid)}`,
    `DTSTAMP:${calendarStamp(now)}`,
    `DTSTART:${calendarStamp(event.start)}`,
    `DTEND:${calendarStamp(event.end)}`,
    `SUMMARY:${calendarText(event.summary)}`,
    `LOCATION:${calendarText(event.location)}`,
    `DESCRIPTION:${calendarText(event.description)}`,
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return `${lines.map(foldCalendarLine).join("\r\n")}\r\n`;
}

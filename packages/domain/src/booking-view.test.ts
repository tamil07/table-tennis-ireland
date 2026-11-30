import { describe, expect, it } from "vitest";
import {
  allowedActions,
  bookingIcs,
  bookingWindow,
  myBookings,
  sessionSeats,
  waitingPosition,
} from "./booking-view";
import {
  bookingUpdate,
  CANCEL_HOURS,
  CHECK_IN_GRACE_MINUTES,
  initialTables,
  OPEN_DAYS_AHEAD,
} from "./session-booking";
import type {
  BookingAction,
  BookingActor,
  BookingBoard,
  PlaceRequest,
  PracticeSession,
} from "./session-booking";
import { demoClub } from "./operations-demo";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const start = Date.parse("2027-03-29T18:00:00Z");
const session: PracticeSession = {
  id: "session",
  date: "2027-03-29",
  label: "Monday",
  start,
  end: start + 2 * HOUR,
};
const request = (
  status: PlaceRequest["status"],
  values: Partial<PlaceRequest> = {},
): PlaceRequest => ({
  id: "booking",
  groupId: "booking",
  sessionId: session.id,
  playerId: "player",
  partnerName: null,
  requesterId: "player",
  tableId: status === "waiting" ? null : 7,
  place: status === "waiting" ? null : 0,
  status,
  holdUntil: status === "offered" ? start : 0,
  checkedInAt: null,
  walkIn: false,
  createdAt: start - DAY,
  ...values,
});
const board = (record: PlaceRequest): BookingBoard => ({
  tables: { [session.id]: initialTables() },
  requests: [record],
});
const actor = (
  staff: boolean,
  mine: boolean,
): BookingActor => ({
  id: staff ? "staff" : mine ? "player" : "other",
  players: mine ? ["player"] : [],
  maintainer: staff,
});

describe("booking view helpers", () => {
  it("describes the booking window including closures", () => {
    expect(
      bookingWindow(session, start - (OPEN_DAYS_AHEAD + 1) * DAY),
    ).toEqual({
      state: "not_open",
      opensAt: start - OPEN_DAYS_AHEAD * DAY,
    });
    expect(bookingWindow(session, start - HOUR).state).toBe("open");
    expect(bookingWindow(session, start).state).toBe("walk_in");
    expect(bookingWindow(session, session.end).state).toBe("ended");
    expect(
      bookingWindow(
        { ...session, cancelled: true, closedReason: "Public holiday" },
        start - HOUR,
      ),
    ).toEqual({ state: "closed", reason: "Public holiday" });
  });

  it("projects two seats and reservable capacity per table", () => {
    const occupied = request("confirmed");
    const view = sessionSeats(board(occupied), session, start - HOUR);
    expect(view.tables).toHaveLength(12);
    expect(view.tables.find((table) => table.id === 7)?.seats).toEqual([
      { place: 0, request: occupied },
      { place: 1, request: undefined },
    ]);
    expect(view).toMatchObject({ free: 11, total: 12 });
  });

  it("lists current family bookings in session order and positions waiting players", () => {
    const state = demoClub(start - 9 * DAY);
    const sessions = state.sessions
      .filter((candidate) => candidate.end > start - 9 * DAY)
      .slice(0, 2);
    state.board.requests = [
      {
        ...request("waiting", { id: "second", createdAt: 2 }),
        sessionId: sessions[1].id,
      },
      {
        ...request("confirmed", { id: "first", createdAt: 1 }),
        sessionId: sessions[0].id,
      },
      {
        ...request("waiting", {
          id: "other",
          playerId: "other",
          createdAt: 0,
        }),
        sessionId: sessions[1].id,
      },
    ];
    expect(
      myBookings(state, ["player"], start - 9 * DAY).map(
        ({ request: item }) => item.id,
      ),
    ).toEqual(["first", "second"]);
    expect(waitingPosition(state.board, sessions[1].id, "second")).toBe(2);
    expect(waitingPosition(state.board, sessions[1].id, "missing")).toBeUndefined();
  });

  it("matches bookingUpdate action gates across times and roles", () => {
    const times = [
      start - 15 * DAY,
      start - 3 * HOUR,
      start - 119 * MINUTE,
      start - 61 * MINUTE,
      start - 59 * MINUTE,
      start,
      start + 9 * MINUTE,
      start + CHECK_IN_GRACE_MINUTES * MINUTE,
      session.end,
      session.end + 1,
    ];
    const roles = [
      { staff: false, mine: false },
      { staff: false, mine: true },
      { staff: true, mine: false },
    ];
    const cases: {
      key: keyof Pick<
        ReturnType<typeof allowedActions>,
        "cancel" | "checkIn" | "accept" | "decline" | "release" | "move"
      >;
      record: () => PlaceRequest;
      action: BookingAction;
    }[] = [
      {
        key: "cancel",
        record: () => request("confirmed"),
        action: { type: "cancel", id: "booking" },
      },
      {
        key: "checkIn",
        record: () => request("confirmed"),
        action: { type: "checkin", id: "booking" },
      },
      {
        key: "accept",
        record: () => request("offered"),
        action: { type: "accept", id: "booking" },
      },
      {
        key: "decline",
        record: () => request("offered"),
        action: { type: "decline", id: "booking" },
      },
      {
        key: "release",
        record: () => request("confirmed"),
        action: { type: "release", id: "booking" },
      },
      {
        key: "move",
        record: () => request("confirmed"),
        action: {
          type: "move",
          id: "booking",
          tableId: 8,
          place: 0,
        },
      },
    ];

    for (const at of times)
      for (const role of roles)
        for (const item of cases) {
          const record = item.record();
          const allowed = allowedActions(
            record,
            session,
            role,
            at,
            CANCEL_HOURS,
          )[item.key];
          let accepted = true;
          try {
            bookingUpdate(
              board(record),
              session,
              actor(role.staff, role.mine),
              item.action,
              at,
              { holdMinutes: 60, cancelHours: CANCEL_HOURS },
            );
          } catch {
            accepted = false;
          }
          expect(
            allowed,
            `${item.key} at ${at - start}ms for ${JSON.stringify(role)}`,
          ).toBe(accepted);
        }
  });

  it("builds a folded, escaped UTC iCalendar booking with CRLF", () => {
    const calendar = bookingIcs(
      {
        uid: "booking,one@example.invalid",
        start: Date.parse("2027-03-28T00:30:00+00:00"),
        end: Date.parse("2027-03-28T02:30:00+01:00"),
        summary: "Table practice — Leeside",
        location:
          "James Kenneally Sports Hall; Hollyhill Lane, Gurranabraher, Cork",
        description:
          "Table 8, left end\nBring a bat; this deliberately long sentence forces the UTF-8 calendar line to fold correctly.",
      },
      Date.parse("2027-03-27T12:00:00Z"),
    );
    expect(calendar).toContain("DTSTART:20270328T003000Z\r\n");
    expect(calendar).toContain("DTEND:20270328T013000Z\r\n");
    expect(calendar).toContain("SUMMARY:Table practice — Leeside\r\n");
    expect(calendar).toContain(
      "LOCATION:James Kenneally Sports Hall\\; Hollyhill Lane\\, Gurranabraher\\,",
    );
    expect(calendar.replaceAll("\r\n ", "")).toContain(
      "DESCRIPTION:Table 8\\, left end\\nBring a bat\\; this deliberately long sentence",
    );
    expect(calendar.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(calendar.replaceAll("\r\n", "")).not.toContain("\n");
    for (const line of calendar.split("\r\n").filter(Boolean))
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });
});

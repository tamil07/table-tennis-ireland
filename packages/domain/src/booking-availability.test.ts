import { describe, expect, it } from "vitest";
import { applyClubCommand, clubView, demoClub, notificationEligible } from "./index";
import type { ClubState, Principal } from "./operations";

const now = Date.parse("2026-11-30T12:00:00Z");
const owner: Principal = { id: "demo-admin", email: "owner@example.invalid", verified: true };
const member: Principal = { id: "demo-player", email: "member@example.invalid", verified: true };
const opponent = { ...member, id: "demo-opponent" };
let sequence = 0;
const run = (s: ClubState, type: string, data: Record<string, unknown>, actor = owner, at = now) =>
  applyClubCommand(s, actor, { id: `switch-${++sequence}`, type, data, expectedVersion: s.version }, at);
const sessionId = (s: ClubState) => s.sessions.find((x) => x.start > now)!.id;
const book = (s: ClubState, actor = member) => run(s, "booking", {
  session: sessionId(s), action: { type: "request", playerId: actor.id, tableId: 7, place: 0 },
}, actor);
const pause = (s: ClubState) => run(s, "booking_settings", { enabled: false });
const resume = (s: ClubState) => run(s, "booking_settings", { enabled: true });

describe("club-wide booking switch and dated opening sessions", () => {
  it("keeps existing clubs enabled when the optional setting is absent", () => {
    const s = demoClub(now);
    expect(s.settings.tableBookingsEnabled).toBeUndefined();
    expect(book(s).board.requests).toHaveLength(1);
  });

  it("allows owner/current access managers, audits the change and exposes status to members", () => {
    let s = pause(demoClub(now));
    expect(s.settings.tableBookingsEnabled).toBe(false);
    expect(s.audit.at(-1)).toMatchObject({ actor: owner.id, action: "booking_settings" });
    expect(clubView(s, member.id).settings.tableBookingsEnabled).toBe(false);
    s.grants[opponent.id] = ["access"];
    s = run(s, "booking_settings", { enabled: true }, opponent);
    expect(s.settings.tableBookingsEnabled).toBe(true);
    s.grants[opponent.id] = [];
    expect(() => run(s, "booking_settings", { enabled: false }, opponent)).toThrow("permission");
  });

  it("refuses players, booking-only staff and non-boolean payloads without changing state", () => {
    const s = demoClub(now);
    expect(() => run(s, "booking_settings", { enabled: false }, member)).toThrow("permission");
    s.grants[opponent.id] = ["booking"];
    expect(() => run(s, "booking_settings", { enabled: false }, opponent)).toThrow("permission");
    expect(() => run(s, "booking_settings", { enabled: "false" })).toThrow("enabled");
    expect(s.settings.tableBookingsEnabled).toBeUndefined();
    expect(s.audit).toHaveLength(0);
  });

  it("rejects stale changes and makes repeated requests idempotent", () => {
    const s = demoClub(now), command = { id: "toggle-once", type: "booking_settings", data: { enabled: false }, expectedVersion: s.version };
    const next = applyClubCommand(s, owner, command, now);
    expect(applyClubCommand(next, owner, command, now)).toEqual(next);
    expect(() => applyClubCommand(next, owner, { ...command, id: "different-request" }, now)).toThrow("Conflict");
  });

  it("blocks reservations, waiting joins and staff walk-ins during a pause", () => {
    const s = pause(demoClub(now));
    expect(() => book(s)).toThrow("paused");
    expect(() => run(s, "booking", { session: sessionId(s), action: { type: "wait", id: "wait", playerId: member.id } }, member)).toThrow("paused");
    expect(() => run(s, "booking", { session: "demo-current", action: { type: "request", playerId: owner.id, tableId: 1, place: 0, walkIn: true } })).toThrow("paused");
    expect(s.board.requests).toHaveLength(0);
  });

  it("preserves reservations and supports normal cancellation without creating offers", () => {
    let s = book(demoClub(now));
    s = run(s, "booking", { session: sessionId(s), action: { type: "wait", id: "wait", playerId: opponent.id } }, opponent);
    const reserved = structuredClone(s.board.requests);
    s = pause(s);
    expect(s.board.requests).toEqual(reserved);
    s = run(s, "booking", { session: sessionId(s), action: { type: "cancel", id: reserved[0].id } }, member);
    expect(s.board.requests.find((r) => r.playerId === opponent.id)?.status).toBe("waiting");
    expect(s.board.requests[0].status).toBe("cancelled");
  });

  it("keeps existing check-in and staff moves available while paused", () => {
    let s = pause(book(demoClub(now)));
    const request = s.board.requests[0];
    s = run(s, "booking", { session: request.sessionId, action: { type: "move", id: request.id, tableId: 8, place: 0 } });
    s = run(s, "booking", { session: request.sessionId, action: { type: "checkin", id: request.id } }, member, s.sessions.find((x) => x.id === request.sessionId)!.start);
    expect(s.board.requests[0].tableId).toBe(8);
    expect(s.board.requests[0].checkedInAt).toBeTruthy();
    expect(s.attendance).toHaveLength(0);
  });

  it("blocks cross-session rescheduling atomically while paused", () => {
    const s = pause(book(demoClub(now))), before = structuredClone(s.board);
    const target = s.sessions.find((x) => x.start > now && x.id !== s.board.requests[0].sessionId)!;
    expect(() => run(s, "reschedule_booking", { booking: s.board.requests[0].id, session: target.id, table: 7, place: 1, reason: "Test move" })).toThrow("paused");
    expect(s.board).toEqual(before);
  });

  function offered() {
    let s = book(demoClub(now));
    s = run(s, "booking", { session: sessionId(s), action: { type: "wait", id: "waiting", playerId: opponent.id } }, opponent);
    return run(s, "booking", { session: sessionId(s), action: { type: "cancel", id: s.board.requests[0].id } }, member);
  }

  it("keeps offer deadlines, blocks acceptance and suppresses queued offer delivery", () => {
    const before = offered(), offer = before.board.requests.find((r) => r.playerId === opponent.id)!;
    const s = pause(before);
    expect(s.board.requests.find((r) => r.id === offer.id)).toEqual(offer);
    expect(() => run(s, "booking", { session: offer.sessionId, action: { type: "accept", id: offer.id } }, opponent)).toThrow("paused");
    const notice = s.notices.find((n) => n.entity === offer.id && n.kind === "booking_offered")!;
    expect(notice).toBeDefined();
    expect(notificationEligible(s, notice, now)).toBe(false);
    expect(notificationEligible(resume(s), notice, now)).toBe(true);
  });

  it("expires existing offers during the pause without passing them to another player", () => {
    let s = offered();
    s = run(s, "booking", { session: sessionId(s), action: { type: "wait", id: "next-waiter", playerId: member.id } }, member);
    s = pause(s);
    const deadline = s.board.requests.find((r) => r.status === "offered")!.holdUntil;
    s = run(s, "jobs", {}, { ...owner, id: "scheduler", system: true }, deadline + 1);
    expect(s.board.requests.some((r) => r.status === "offered")).toBe(false);
    expect(s.board.requests.find((r) => r.id === "next-waiter")?.status).toBe("waiting");
    expect(resume(s).board.requests.some((r) => r.status === "offered")).toBe(false);
  });

  it("enabling materializes the existing opening timetable without inventing weekly hours", () => {
    const original = pause(demoClub(now));
    original.sessions = [];
    const s = resume(original);
    expect(s.sessions.some((x) => x.source === "timetable" && x.start > now)).toBe(true);
    expect(s.board.requests).toHaveLength(0);
    expect(s.timetable?.weekly).toHaveLength(5);
    expect(resume(s).sessions).toEqual(s.sessions);
  });

  it("resuming never overrides a holiday closure, and reopening it restores timetable slots", () => {
    let s = resume(pause(demoClub(now)));
    s = run(s, "import_holidays", { year: 2026 });
    s = run(s, "decide_holiday", { date: "2026-12-25", decision: "closed" });
    s = resume(pause(s));
    const christmas = s.sessions.find((x) => x.source === "timetable" && x.date === "2026-12-25")!;
    expect(christmas.cancelled).toBe(true);
    expect(s.closures.some((c) => c.active && c.id === "holiday-2026-12-25")).toBe(true);
    s = run(s, "decide_holiday", { date: "2026-12-25", decision: "open" });
    expect(s.sessions.find((x) => x.id === christmas.id)?.cancelled).toBe(false);
  });

  it("new hall closures block offer acceptance and rescheduling while retaining booking records", () => {
    let s = offered();
    const target = s.sessions.find((x) => x.id === sessionId(s))!;
    // Test the live closure guard independently of timetable cancellation reconciliation.
    s.closures.push({ id: "maintenance", start: target.start, end: target.end, reason: "Maintenance", active: true });
    const offer = s.board.requests.find((r) => r.status === "offered")!;
    expect(() => run(s, "booking", { session: target.id, action: { type: "accept", id: offer.id } }, opponent)).toThrow("Maintenance");
    const original = book(demoClub(now));
    original.closures.push({ id: "other-maintenance", start: original.sessions[2].start, end: original.sessions[2].end, reason: "Maintenance", active: true });
    expect(() => run(original, "reschedule_booking", { booking: original.board.requests[0].id, session: original.sessions[2].id, table: 7, place: 1, reason: "Test move" })).toThrow("Maintenance");
    expect(original.board.requests[0].status).toBe("confirmed");
  });
});

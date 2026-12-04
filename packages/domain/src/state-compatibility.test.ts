import { describe, expect, it } from "vitest";
import { applyClubCommand, clubView, demoClub, tableBookingsAvailable, upgradeClubState } from "./index";

const now = Date.parse("2026-12-04T12:00:00Z");
const owner = { id: "demo-admin", email: "owner@example.invalid", verified: true };
function legacy() {
  const state = demoClub(now);
  delete (state as Partial<typeof state>).publicHolidays;
  return state;
}

describe("non-destructive runtime state compatibility", () => {
  it("enables bookings on the pre-holiday state without an undefined.find crash", () => {
    const state = legacy();
    const before = JSON.stringify(state);
    const upgraded = applyClubCommand(state, owner, {
      id: "legacy-enable", type: "booking_settings", expectedVersion: state.version, data: { enabled: true },
    }, now);
    expect(upgraded.publicHolidays).toEqual([]);
    expect(upgraded.settings.tableBookingsEnabled).toBe(true);
    expect(upgraded.sessions.some((s) => s.source === "timetable")).toBe(true);
    expect(JSON.stringify(state)).toBe(before);
    expect(upgraded.people).toEqual(state.people);
    expect(upgraded.memberships).toEqual(state.memberships);
    expect(upgraded.payments).toEqual(state.payments);
  });

  it("upgrades member views and direct availability checks for older backend/local snapshots", () => {
    const state = legacy();
    expect(clubView(state, "demo-player").publicHolidays).toEqual([]);
    expect(tableBookingsAvailable(state, state.sessions[1])).toBe(true);
    expect(state.publicHolidays).toBeUndefined();
  });

  it("preserves every existing field and record, including reservations and closure decisions", () => {
    const current = demoClub(now);
    const booked = applyClubCommand(current, { ...owner, id: "demo-player" }, {
      id: "legacy-booking", type: "booking", data: { session: current.sessions[1].id, action: { type: "request", playerId: "demo-player", tableId: 7, place: 0 } },
    }, now);
    const original = JSON.parse(JSON.stringify(booked));
    delete original.publicHolidays;
    original.futureMetadata = { marker: "Preserve unrecognized saved fields" };
    original.closures.push({ id: "known-closure", start: current.sessions[1].start, end: current.sessions[1].end, reason: "Existing maintenance", active: true });
    const upgraded = upgradeClubState(original);
    expect(upgraded).toEqual({ ...original, publicHolidays: [] });
    expect(upgraded.version).toBe(original.version);
    expect(tableBookingsAvailable(upgraded, current.sessions[1])).toBe(false);
    expect(upgradeClubState(upgraded)).toBe(upgraded);
    const modern = demoClub(now);
    modern.publicHolidays = [{ date: "2026-12-25", name: "Christmas", decision: "closed" }];
    expect(upgradeClubState(modern)).toBe(modern);
    expect(upgradeClubState(modern).publicHolidays).toEqual(modern.publicHolidays);
  });

  it.each([null, "invalid", {}])("refuses malformed holiday data instead of treating it as no closures: %j", (value) => {
    const state = { ...demoClub(now), publicHolidays: value };
    expect(() => upgradeClubState(state)).toThrow("holiday");
  });

  it.each(["people", "memberships", "sessions", "audit", "processed", "closures"])("does not invent empty critical %s collections", (key) => {
    const state = { ...demoClub(now), [key]: undefined };
    expect(() => upgradeClubState(state)).toThrow(key);
  });

  it("refuses a partial timetable instead of overwriting existing opening hours", () => {
    const state = { ...demoClub(now), timetable: { overrides: [] } };
    expect(() => upgradeClubState(state)).toThrow("timetable");
    expect(state.timetable).toEqual({ overrides: [] });
  });
});

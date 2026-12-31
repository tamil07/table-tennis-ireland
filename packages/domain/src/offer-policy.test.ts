import { describe, expect, it } from "vitest";
import { applyClubCommand, emptyClub } from "./operations";
import { demoClub } from "./operations-demo";
import { OFFER_MINUTES } from "./session-booking";
const now = Date.parse("2027-01-04T12:00:00Z");
describe("approved waiting-list offer duration", () => {
  it("uses the approved hour for a new club", () =>
    expect(emptyClub("club", "Club", "owner").settings.holdMinutes).toBe(
      OFFER_MINUTES,
    ));
  it("does not shorten a new offer to a historical legacy hold default", () => {
    let s = demoClub(now);
    s.settings.holdMinutes = 30;
    const session = s.sessions.find((x) => x.start > now)!;
    s.board.tables[session.id] = [{ id: 7, use: "reservable" }];
    const actor = {
      id: "demo-admin",
      email: "admin@example.invalid",
      verified: true,
    };
    let count = 0;
    const run = (action: Record<string, unknown>) => {
      const id = `offer-rule-${++count}`;
      const who =
        typeof action.playerId === "string"
          ? { ...actor, id: action.playerId }
          : actor;
      s = applyClubCommand(
        s,
        who,
        {
          id,
          type: "booking",
          data: { session: session.id, action: { id, ...action } },
        },
        now,
      );
    };
    run({ type: "request", playerId: "demo-player", tableId: 7, place: 0 });
    run({ type: "request", playerId: "demo-opponent", tableId: 7, place: 1 });
    run({ type: "wait", playerId: "demo-coach" });
    const booked = s.board.requests.find((r) => r.playerId === "demo-player")!;
    run({ type: "cancel", id: booked.id });
    expect(
      s.board.requests.find((r) => r.playerId === "demo-coach")!.holdUntil -
        now,
    ).toBe(60 * 60000);
    expect(s.settings.holdMinutes).toBe(30); // Read compatibility does not silently rewrite saved settings.
    const deadline = s.board.requests.find(
      (r) => r.playerId === "demo-coach",
    )!.holdUntil;
    s = applyClubCommand(
      s,
      actor,
      {
        id: "unrelated-policy-save",
        type: "operations_settings",
        data: {
          trialMonths: 1,
          reminders: [],
          holdMinutes: 12,
          cancelHours: 2,
        },
      },
      now + 1000,
    );
    expect(s.settings.holdMinutes).toBe(30);
    expect(
      s.board.requests.find((r) => r.playerId === "demo-coach")!.holdUntil,
    ).toBe(deadline);
  });
});

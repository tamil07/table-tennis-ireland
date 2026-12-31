import { describe, expect, it } from "vitest";
import { applyClubCommand, emptyClub, upgradeClubState } from "./operations";
import { currentDublinYear, holidayYears } from "./holidays";
const now = Date.parse("2027-01-01T12:00:00Z");
describe("explicit policy publication and supported calendar years", () => {
  it("never fills or mutates blank or cleared contacts/policy during reads", () => {
    const state = emptyClub("club", "Club", "owner");
    const before = structuredClone(state);
    Object.freeze(state.settings);
    expect(upgradeClubState(state).settings).toEqual(before.settings);
    expect(state).toEqual(before);
  });
  it("refuses an application before policy configuration and permits an explicitly configured policy", () => {
    const state = emptyClub("club", "Club", "owner");
    const actor = {
      id: "new",
      email: "adult@example.invalid",
      verified: true,
      emailVerified: true,
    };
    const command = {
      id: "apply",
      type: "join",
      data: {
        firstName: "Test",
        lastName: "Adult",
        adult: true,
        consent: true,
      },
    };
    expect(() => applyClubCommand(state, actor, command, now)).toThrow(
      "has not published",
    );
    state.settings.privacy = "Management privacy contact";
    state.settings.policy = "Published by management";
    expect(applyClubCommand(state, actor, command, now).people[0].id).toBe(
      "new",
    );
  });
  it("starts in the current Dublin year and derives the available years from reference data", () => {
    expect(currentDublinYear(now)).toBe(2027);
    expect(holidayYears()).toContain(2027);
    expect(holidayYears()).not.toContain(2036);
    expect(currentDublinYear(Date.parse("2036-01-01T00:00:00Z"))).toBe(2036);
  });
});

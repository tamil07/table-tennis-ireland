import { describe, it, expect } from "vitest";
import { applyClubCommand as apply, clubView } from "./operations";
import type { ClubState, Principal } from "./operations";
import { demoClub } from "./operations-demo";

const now = Date.parse("2026-11-07T13:00:00Z");
const admin: Principal = { id: "demo-admin", email: "owner@example.invalid", verified: true };
const newcomer: Principal = { id: "claimant-1", email: "new.member@example.invalid", verified: true };
let sequence = 0;
const run = (s: ClubState, actor: Principal, type: string, data: Record<string, unknown>) =>
  apply(s, actor, { id: `claim-${++sequence}`, type, data }, now);

/** An adult player record with no login, and a staff-entered email address. */
function recordWithoutLogin(s: ClubState) {
  const record = s.people.find((p) => !p.junior && p.status === "player" && !["demo-admin", "demo-player"].includes(p.id) && p.id !== s.owner && !s.grants[p.id]?.length);
  if (!record) throw new Error("demo club needs an adult player record for this test");
  return {
    ...s,
    people: s.people.map((p) =>
      p.id === record.id ? { ...p, email: "", emailVerified: false, accountLinked: false, recordEmail: "new.member@example.invalid" } : p,
    ),
    record: record.id,
  } as ClubState & { record: string };
}

describe("a player record added without a login can be claimed later", () => {
  it("refuses a claim after issuer revocation or a corrected invitation address", () => {
    let s = recordWithoutLogin(demoClub(now));
    s.grants["demo-player"] = ["membership"];
    s = run(s, { ...admin, id: "demo-player" }, "invite_claim", { player: s.record }) as typeof s;
    const command = { id: "accept-revoked", type: "claim_record", data: { claim: s.claims![0].id, adult: true, consent: true } };
    s.grants["demo-player"] = [];
    expect(() => apply(s, newcomer, command, now)).toThrow("no longer authorized");
    s.grants["demo-player"] = ["membership"];
    s.people.find((p) => p.id === s.record)!.recordEmail = "corrected@example.invalid";
    expect(() => apply(s, newcomer, command, now)).toThrow("no longer authorized");
  });
  it("refuses privileged source profiles, including a privilege added after invitation", () => {
    const s = recordWithoutLogin(demoClub(now));
    s.grants[s.record] = ["access"];
    expect(() => run(s, admin, "invite_claim", { player: s.record })).toThrow("Privileged");
    s.grants[s.record] = [];
    const invited = run(s, admin, "invite_claim", { player: s.record });
    invited.grants[s.record] = ["access"];
    expect(() => run(invited, newcomer, "claim_record", { claim: invited.claims![0].id, adult: true, consent: true })).toThrow("Privileged");
  });
  it("preserves historical actors and free text while moving operational references", () => {
    const s = recordWithoutLogin(demoClub(now));
    s.notes.push({ id: "history-note", author: admin.id, player: s.record, body: s.record });
    s.audit.push({ id: "historical", actor: s.record, action: "old-action", at: new Date(now).toISOString(), changes: {} });
    const invited = run(s, admin, "invite_claim", { player: s.record });
    const linked = run(invited, newcomer, "claim_record", { claim: invited.claims![0].id, adult: true, consent: true });
    expect(linked.notes[0]).toMatchObject({ player: newcomer.id, body: s.record });
    expect(linked.audit.find((a) => a.id === "historical")!.actor).toBe(s.record);
    expect(linked.owner).toBe(s.owner);
  });
  it("keeps the email on the record and never shows it to a member", () => {
    const s = recordWithoutLogin(demoClub(now));
    expect(s.people.find((p) => p.id === s.record)!.recordEmail).toBe("new.member@example.invalid");
    expect(clubView(s, "demo-player").people.find((p) => p.id === s.record)?.recordEmail).toBeUndefined();
    expect(clubView(s, admin.id).people.find((p) => p.id === s.record)!.recordEmail).toBe("new.member@example.invalid");
  });

  it("sends a claim invitation to the record's email, and only one at a time", () => {
    const s = recordWithoutLogin(demoClub(now));
    const invited = run(s, admin, "invite_claim", { player: s.record });
    expect(invited.claims).toHaveLength(1);
    expect(invited.claims![0]).toMatchObject({ player: s.record, email: "new.member@example.invalid", status: "pending" });
    expect(() => run(invited, admin, "invite_claim", { player: s.record })).toThrow("already pending");
  });

  it("links the record to the person's own login, and moves their references with it", () => {
    const s = recordWithoutLogin(demoClub(now));
    const invited = run(s, admin, "invite_claim", { player: s.record });
    const claimId = invited.claims![0].id;
    const linked = apply(invited, newcomer, { id: "claim-accept", type: "claim_record", data: { claim: claimId, adult: true, consent: true } }, now);
    expect(linked.people.some((p) => p.id === s.record)).toBe(false);
    const person = linked.people.find((p) => p.id === newcomer.id)!;
    expect(person).toMatchObject({ email: "new.member@example.invalid", emailVerified: true, accountLinked: true });
    expect(person.recordEmail).toBeUndefined();
    expect(linked.claims![0]).toMatchObject({ status: "accepted", acceptedBy: newcomer.id });
  });

  it("refuses a claim from a different email address", () => {
    const s = recordWithoutLogin(demoClub(now));
    const invited = run(s, admin, "invite_claim", { player: s.record });
    const other: Principal = { id: "someone-else", email: "other@example.invalid", verified: true };
    expect(() => apply(invited, other, { id: "claim-x", type: "claim_record", data: { claim: invited.claims![0].id, adult: true, consent: true } }, now))
      .toThrow("verified email address this invitation was sent to");
  });

  it("refuses a claim from someone who already has a record, and asks for a merge", () => {
    const s = recordWithoutLogin(demoClub(now));
    const invited = run(s, admin, "invite_claim", { player: s.record });
    const existing: Principal = { id: "demo-player", email: "new.member@example.invalid", verified: true };
    expect(() => apply(invited, existing, { id: "claim-y", type: "claim_record", data: { claim: invited.claims![0].id, adult: true, consent: true } }, now))
      .toThrow("merge the two records");
  });

  it("does not send a claim for a record that has no email, or for a junior", () => {
    const s = recordWithoutLogin(demoClub(now));
    const noEmail = { ...s, people: s.people.map((p) => (p.id === s.record ? { ...p, recordEmail: undefined } : p)) };
    expect(() => run(noEmail, admin, "invite_claim", { player: s.record })).toThrow("Add the person's email address");
    const junior = demoClub(now).people.find((p) => p.junior);
    if (junior) expect(() => run(demoClub(now), admin, "invite_claim", { player: junior.id })).toThrow("guardian");
  });

  it("a revoked claim cannot be used", () => {
    const s = recordWithoutLogin(demoClub(now));
    const invited = run(s, admin, "invite_claim", { player: s.record });
    const claimId = invited.claims![0].id;
    const revoked = run(invited, admin, "revoke_claim", { claim: claimId });
    expect(() => apply(revoked, newcomer, { id: "claim-z", type: "claim_record", data: { claim: claimId, adult: true, consent: true } }, now))
      .toThrow("expired, been revoked or been used");
  });
});

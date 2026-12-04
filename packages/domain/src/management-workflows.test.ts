import { describe, expect, it } from "vitest";
import { applyClubCommand, clubView, demoClub, featureEnabled, memberAppAddress, memberWorkspaceLink, notificationEligible, notificationText, safeClubReturn, upgradeClubState } from "./index";
import type { ClubState, Principal } from "./operations";
const now = Date.parse("2026-11-30T12:00:00Z");
const owner: Principal = { id: "demo-admin", email: "owner@example.invalid", verified: true, emailVerified: true };
const player: Principal = { ...owner, id: "demo-player", email: "demo-player@example.invalid" };
const invitee: Principal = { ...owner, id: "new-manager", email: "new@example.invalid" };
let sequence = 0;
const run = (s: ClubState, type: string, data: Record<string, unknown>, actor = owner, at = now) => applyClubCommand(s, actor, { id: `workflow-${++sequence}`, type, data, expectedVersion: s.version }, at);
const invite = (s = demoClub(now), actor = owner) => run(s, "invite_manager", { email: invitee.email.toUpperCase(), permissions: ["membership"] }, actor);
const accept = (s: ClubState, actor = invitee, at = now) => run(s, "accept_invitation", { invitation: s.invitations![0].id, firstName: "New", lastName: "Manager", adult: true, consent: true }, actor, at);
const alternate = { id: "other", kind: "email", label: "Other mailbox", value: "alternate@example.invalid" };

describe("management invitations and current authorization", () => {
  it("creates bounded email-bound outreach without a person, membership or permission grant", () => {
    const s = invite();
    expect(s.people.some((p) => p.id === invitee.id)).toBe(false);
    expect(s.grants[invitee.id]).toBeUndefined();
    expect(s.invitations![0]).toMatchObject({ email: invitee.email, issuer: owner.id, status: "pending", expires: now + 7 * 86400000 });
    expect(notificationEligible(s, s.notices.at(-1)!, now)).toBe(true);
    const body = notificationText(s, s.notices.at(-1)!, "https://app.example.invalid");
    expect(body).toContain(`invite=${s.invitations![0].id}`);
    expect(body).not.toContain("demo-junior");
    expect(body).toContain("link alone grants no access");
  });
  it("accepts with a verified matching account and explicit consent, atomically creating one adult profile", () => {
    let s = accept(invite());
    expect(s.people.find((p) => p.id === invitee.id)).toMatchObject({ accountLinked: true, emailVerified: true, status: "pending" });
    expect(s.grants[invitee.id]).toEqual(["membership"]);
    expect(s.invitations![0]).toMatchObject({ status: "accepted", acceptedBy: invitee.id });
    expect(s.memberships).toHaveLength(1);
    expect(notificationEligible(s, s.notices.at(-1)!, now)).toBe(false);
    expect(() => accept(s)).toThrow("used");
    s = run(s, "plan", { plan: "", name: "Manager plan", months: 1, price: 100, entitlement: "Practice", active: true }, invitee);
    expect(s.plans.at(-1)!.name).toBe("Manager plan");
  });
  it("refuses forwarded links, unverified emails and expired invitations", () => {
    const s = invite();
    expect(() => accept(s, player)).toThrow("verified email");
    expect(() => accept(s, { ...invitee, emailVerified: false })).toThrow("verified email");
    expect(() => accept(s, invitee, now + 7 * 86400000)).toThrow("expired");
    expect(s.grants[invitee.id]).toBeUndefined();
  });
  it("suppresses revoked outreach and refuses acceptance", () => {
    const initial = invite(), s = run(initial, "revoke_invitation", { invitation: initial.invitations![0].id });
    expect(notificationEligible(s, s.notices.at(-1)!, now)).toBe(false);
    expect(() => accept(s)).toThrow("revoked");
  });
  it("rechecks the issuer's current access permission", () => {
    let s = demoClub(now);
    s.grants[player.id] = ["access"];
    s = invite(s, player);
    s = run(s, "grant", { player: player.id, permissions: [] });
    expect(() => accept(s)).toThrow("issuer");
    expect(notificationEligible(s, s.notices.at(-1)!, now)).toBe(false);
  });
  it("does not union stale permissions or let a junior or owner accept", () => {
    const initial = invite();
    initial.people.push({ ...initial.people[0], id: invitee.id });
    initial.grants[invitee.id] = ["content"];
    expect(accept(initial).grants[invitee.id]).toEqual(["membership"]);
    initial.people.at(-1)!.junior = true;
    expect(() => accept(initial)).toThrow("adult");
    const ownerInvite = invite(); ownerInvite.invitations![0].email = owner.email;
    expect(() => accept(ownerInvite, owner)).toThrow("owner");
  });
  it("requires current access management and refuses malformed or duplicate invitations", () => {
    expect(() => invite(demoClub(now), player)).toThrow("permission");
    const s = invite();
    expect(() => invite(s)).toThrow("pending invitation");
    expect(() => run(s, "invite_manager", { email: "bad", permissions: ["membership"] })).toThrow("valid invitation");
    expect(() => run(s, "invite_manager", { email: "ok@example.invalid", permissions: ["root"] })).toThrow("valid management");
    expect(() => run(s, "invite_manager", { email: "ok@example.invalid", permissions: [] })).toThrow("valid management");
  });
  it("keeps invitations and their audit addresses private to access managers", () => {
    const s = invite(); s.grants[player.id] = ["membership", "communications"];
    const view = clubView(s, player.id);
    expect(view.invitations).toEqual([]);
    expect(JSON.stringify(view)).not.toContain(invitee.email);
    expect(clubView(s, owner.id).invitations).toHaveLength(1);
  });
  it("acceptance retry is idempotent and revocation immediately removes resulting authority", () => {
    const s = invite(), command = { id: "accept-once", type: "accept_invitation", expectedVersion: s.version, data: { invitation: s.invitations![0].id, firstName: "New", lastName: "Manager", adult: true, consent: true } };
    const accepted = applyClubCommand(s, invitee, command, now);
    expect(applyClubCommand(accepted, invitee, command, now)).toEqual(accepted);
    const revoked = run(accepted, "grant", { player: invitee.id, permissions: [] });
    expect(() => run(revoked, "plan", { name: "Unauthorized" }, invitee)).toThrow("permission");
  });
});

describe("runtime feature switches and safe app entry", () => {
  it("retains historical state and defaults missing flags on without writing", () => {
    const s = demoClub(now), original = structuredClone(s);
    expect(featureEnabled(upgradeClubState(s), "applications")).toBe(true);
    expect(s).toEqual(original);
    expect(() => upgradeClubState({ ...s, settings: { ...s.settings, features: { news: "false" } } })).toThrow("switches");
  });
  it("rejects malformed optional collections rather than causing undefined-property UI errors", () => {
    const s = demoClub(now);
    expect(() => upgradeClubState({ ...s, invitations: [null] })).toThrow("invitation");
    expect(() => upgradeClubState({ ...s, people: [{ ...s.people[0], alternateContacts: [null] }] })).toThrow("contacts");
    expect(s.people).toHaveLength(6);
  });
  it("requires access, validates booleans, audits and retains records when disabled", () => {
    const s = demoClub(now);
    expect(() => run(s, "feature_settings", { feature: "news", enabled: false }, player)).toThrow("permission");
    expect(() => run(s, "feature_settings", { feature: "news", enabled: "false" })).toThrow("valid feature");
    const next = run(s, "feature_settings", { feature: "news", enabled: false });
    expect(next.audit.at(-1)?.action).toBe("feature_settings");
    expect(next.memberships).toEqual(s.memberships);
    expect(next.people).toEqual(s.people);
  });
  it("blocks adult, junior and trial self-applications while retaining manual administration", () => {
    const s = run(demoClub(now), "feature_settings", { feature: "applications", enabled: false });
    for (const [type, actor] of [["join", invitee], ["child", player], ["trial", player]] as const) expect(() => run(s, type, {}, actor)).toThrow("paused");
    expect(run(s, "person", { firstName: "Offline", lastName: "Player", mobile: "", junior: false, guardians: [] }).people.at(-1)!.name).toBe("Offline Player");
    expect(accept(invite(s)).grants[invitee.id]).toEqual(["membership"]);
  });
  it("requires explicit app readiness and a safe HTTPS origin", () => {
    let s = demoClub(now);
    for (const url of ["javascript:alert(1)", "http://app.example.invalid", "https://u:p@app.example.invalid", "https://app.example.invalid/?token=x", "https://app.example.invalid/path"]) expect(() => run(s, "member_app_settings", { url, ready: true })).toThrow("HTTPS");
    s = run(s, "member_app_settings", { url: "https://app.example.invalid", ready: false });
    expect(s.settings.memberAppReady).toBe(false);
    expect(memberWorkspaceLink(null, s.club, "booking")).toBe(`#club=${s.club}&view=booking`);
    expect(memberWorkspaceLink(s.settings.memberAppUrl, s.club, "booking")).toBe(`https://app.example.invalid/#club=${s.club}&view=booking`);
    expect(memberWorkspaceLink("javascript:alert(1)", s.club)).toMatch(/^#/);
  });
  it("preserves safe invitation destinations through Auth without accepting external return URLs", () => {
    expect(safeClubReturn("#view=overview&invite=invite-1")).toBe("#view=overview&invite=invite-1");
    expect(safeClubReturn("https://evil.example.invalid")).toBe("#club-portal");
  });
  it("uses the ready app address in invitation links and rejects unsafe saved addresses", () => {
    let s = invite();
    expect(memberAppAddress(s)).toBeNull();
    s = run(s, "member_app_settings", { url: "https://new-app.example.invalid", ready: true });
    expect(memberAppAddress(s)).toBe("https://new-app.example.invalid");
    expect(notificationText(s, s.notices.at(-1)!, "https://old.example.invalid")).toContain("https://new-app.example.invalid/#club=");
    s.settings.memberAppUrl = "javascript:alert(1)";
    expect(memberAppAddress(s)).toBeNull();
  });
});

describe("private alternate contacts and primary preference", () => {
  const offline = (s: ClubState) => {
    s.people.push({ ...s.people[0], id: "offline-player", name: "Offline Player", email: "", emailVerified: false, accountLinked: false, alternateContacts: [{ ...alternate, kind: "email" }], primaryContact: "other" });
    return s;
  };
  const claim = (s: ClubState) => run(s, "claim_profile", { source: "offline-player", target: player.id, reason: "Verified account history link" });
  it("stores a manual preference without changing verified login or mail delivery", () => {
    const s = run(demoClub(now), "contacts", { player: player.id, contacts: [alternate], primary: "other" }, player);
    const p = s.people.find((p) => p.id === player.id)!;
    expect(p.primaryContact).toBe("other");
    expect(p.email).toBe(player.email);
    expect(p.emailVerified).toBe(true);
    expect(clubView(s, player.id).people.find((p) => p.id === player.id)!.alternateContacts).toHaveLength(1);
    expect(JSON.stringify(clubView(s, "demo-opponent"))).not.toContain(alternate.value);
  });
  it("supports linked guardians and immediately refuses revoked links", () => {
    const s = run(demoClub(now), "contacts", { player: "demo-junior", contacts: [alternate], primary: "other" }, player);
    s.people.find((p) => p.id === "demo-junior")!.guardians = [];
    expect(() => run(s, "contacts", { player: "demo-junior", contacts: [], primary: "email" }, player)).toThrow("linked child");
    expect(JSON.stringify(clubView(s, player.id))).not.toContain(alternate.value);
  });
  it("validates count, duplicates, contact values and primary references", () => {
    const s = demoClub(now), data = { player: player.id, contacts: [alternate], primary: "other" };
    for (const contacts of [[{ ...alternate, value: "bad" }], [{ ...alternate, kind: "mobile", value: "0871234567" }], [alternate, alternate], Array.from({ length: 6 }, (_, index) => ({ ...alternate, id: `c${index}` }))]) expect(() => run(s, "contacts", { ...data, contacts }, player)).toThrow();
    expect(() => run(s, "contacts", { ...data, primary: "missing" }, player)).toThrow("available primary");
    expect(() => run(s, "contacts", { ...data, player: "demo-opponent" }, player)).toThrow("linked child");
  });
  it("preserves both profiles' alternate contacts when linking offline history, without changing Auth email", () => {
    const s = offline(demoClub(now));
    s.people.find((p) => p.id === player.id)!.alternateContacts = [{ id: "existing", label: "Existing contact", kind: "mobile", value: "+353871234567" }];
    const next = claim(s), p = next.people.find((p) => p.id === player.id)!;
    expect(p.alternateContacts?.map((contact) => contact.id)).toEqual(["existing", "other"]);
    expect(p.primaryContact).toBe("other");
    expect(p.email).toBe(player.email);
    expect(p.emailVerified).toBe(true);
    expect(next.people.some((p) => p.id === "offline-player")).toBe(false);
  });
  it("refuses a history link that would silently overwrite or exceed alternate contacts", () => {
    const s = offline(demoClub(now)), target = s.people.find((p) => p.id === player.id)!;
    target.alternateContacts = [{ ...alternate, kind: "email", value: "different@example.invalid" }];
    expect(() => claim(s)).toThrow("conflicting alternate");
    target.alternateContacts = Array.from({ length: 5 }, (_, i) => ({ ...alternate, kind: "email", id: `existing-${i}` }));
    expect(() => claim(s)).toThrow("at most five");
    expect(s.people.some((p) => p.id === "offline-player")).toBe(true);
  });
  it("repairs an unavailable preferred mobile when the profile mobile is cleared", () => {
    const s = demoClub(now), p = s.people.find((p) => p.id === player.id)!;
    p.mobile = "+353871234567"; p.primaryContact = "mobile";
    const next = run(s, "profile", { player: player.id, firstName: "Player", lastName: "Parent", mobile: "", marketing: false }, player);
    expect(next.people.find((p) => p.id === player.id)!.primaryContact).toBe("email");
  });
});

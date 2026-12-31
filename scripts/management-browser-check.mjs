import { expect as baseExpect } from "playwright/test";
const expect = baseExpect.configure({ timeout: 10000 });

// Invoked after the caller has refused live mode. All identities and email are synthetic.
export async function checkManagementWorkflows({ page, appUrl, portal, tab, role, form, save, axe }) {
  console.log("Browser: join-first, feature switches, invitations and private contact preferences");
  await page.goto(appUrl);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await role("demo-admin");
  await portal.getByRole("button", { name: "Reset synthetic workspace", exact: true }).click();
  await tab("Management");
  await portal.getByLabel("Membership applications", { exact: true }).uncheck();
  await expect(portal.getByRole("status")).toContainText("Saved");
  // A historical stored shape and a new authenticated identity, without real accounts.
  await page.evaluate(() => {
    const key = "tti-operations-synthetic-v1", state = JSON.parse(localStorage.getItem(key));
    state.people = state.people.filter((p) => p.id !== "demo-guest");
    localStorage.setItem(key, JSON.stringify(state));
    window.dispatchEvent(new Event("tti-local-change"));
  });
  await role("demo-guest");
  await tab("Overview");
  await expect(portal).toContainText("Club applications are temporarily paused");
  await expect(portal.getByRole("form", { name: "Apply to join the club", exact: true })).toHaveCount(0);
  await role("demo-admin");
  await tab("Management");
  await portal.getByLabel("Membership applications", { exact: true }).check();
  await expect(portal.getByRole("status")).toContainText("Saved");
  await role("demo-guest");
  await tab("Table bookings");
  await expect(portal.getByRole("form", { name: "Apply to join the club", exact: true })).toHaveCount(0);
  await portal.getByRole("button", { name: "Open club application", exact: true }).click();
  const application = await form("Apply to join the club");
  await application.getByLabel("First name", { exact: true }).fill("Synthetic");
  await application.getByLabel("Second name (surname)", { exact: true }).fill("Applicant");
  await application.getByLabel("I accept the published club application/privacy policy", { exact: true }).check();
  await application.getByLabel("I am an adult registering myself or acting as a guardian; juniors use a guardian account", { exact: true }).check();
  await save(application);
  await expect(portal).toContainText("Application submitted");
  await expect(portal).toContainText("You do not need to apply again");
  await expect(portal.getByRole("form", { name: "Apply to join the club", exact: true })).toHaveCount(0);

  const contacts = portal.locator("details").filter({ has: page.locator("summary", { hasText: "Contact preferences for Synthetic Applicant" }) });
  await contacts.locator("summary").click();
  await contacts.getByRole("button", { name: "Add alternate contact", exact: true }).click();
  await contacts.getByLabel("Contact label", { exact: true }).fill("Other mailbox");
  await contacts.getByLabel("Contact value", { exact: true }).fill("alternate@example.invalid");
  await contacts.getByLabel("Preferred contact", { exact: true }).selectOption({ label: "Other mailbox · alternate@example.invalid" });
  await contacts.getByRole("button", { name: "Save contact preferences", exact: true }).click();
  await expect(portal.getByRole("status")).toContainText("Saved");
  await contacts.locator("summary").click();
  await expect(contacts.getByLabel("Contact value", { exact: true })).toHaveValue("alternate@example.invalid");
  await axe("applicant and private contacts", { include: "#club-portal" });
  await role("demo-admin");
  await tab("Management");
  let invitation = await form("Invite a management team member");
  await invitation.getByLabel("Invited adult email", { exact: true }).fill("demo-opponent@example.invalid");
  await invitation.getByLabel("Invitation permissions", { exact: true }).selectOption(["membership"]);
  await save(invitation);
  await portal.getByRole("link", { name: "Open invitation", exact: true }).click();
  await role("demo-player");
  await tab("Overview");
  let accept = await form("Accept management invitation");
  await accept.getByLabel("I am an adult accepting management responsibilities", { exact: true }).check();
  await accept.getByLabel("I accept the published club privacy policy", { exact: true }).check();
  await accept.getByRole("button", { name: "Save", exact: true }).click();
  await expect(portal.getByRole("alert")).toContainText("verified email");
  await role("demo-opponent");
  await tab("Overview");
  accept = await form("Accept management invitation");
  // The newer profile form requires a surname; the one-word synthetic opponent has none.
  await accept.getByLabel("Second name (surname)", { exact: true }).fill("Synthetic");
  await accept.getByLabel("I am an adult accepting management responsibilities", { exact: true }).check();
  await accept.getByLabel("I accept the published club privacy policy", { exact: true }).check();
  await save(accept);
  await expect(portal.getByRole("heading", { name: "Management invitation", exact: true })).toHaveCount(0);
  await tab("People & memberships");
  await expect(portal.getByRole("navigation", { name: "Membership areas" })).toBeVisible();
  await expect(portal).not.toContainText("alternate@example.invalid"); // Contact editor is scoped to the selected person.
}

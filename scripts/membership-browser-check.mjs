import { expect as baseExpect } from "playwright/test";
const expect = baseExpect.configure({ timeout: 10000 });

// Called only after the parent smoke check has verified synthetic mode.
export async function checkMembershipForms({ page, portal, form, save }) {
  console.log(
    "Browser: adult/junior creation, independent editors and membership periods",
  );
  await expect(
    (await form("Create or edit membership type")).getByLabel("Name", { exact: true }),
  ).toHaveValue("");
  const people = () => form("Add or edit a player");
  let f = await people();
  await f.getByLabel("First name", { exact: true }).fill("QA");
  await f.getByLabel("Second name (surname)", { exact: true }).fill("adult one");
  await expect(
    f.getByLabel("Linked adult guardians (juniors only)"),
  ).toHaveCount(0);
  await save(f);
  await expect(portal).toContainText("QA adult one");
  await expect((await people()).getByLabel("First name", { exact: true })).toHaveValue("");
  await (await people()).getByLabel("First name", { exact: true }).fill("QA");
  await (await people()).getByLabel("Second name (surname)", { exact: true }).fill("adult two");
  await save(await people());
  await expect(portal).toContainText("QA adult two");
  const personRow = (name) =>
    portal
      .locator(".ops-row")
      .filter({ hasText: name })
      .filter({
        has: page.getByRole("button", { name: "Edit person", exact: true }),
      });
  await personRow("QA adult one")
    .getByRole("button", { name: "Edit person", exact: true })
    .click();
  await (await people()).getByLabel("First name", { exact: true }).fill("Unsaved");
  await (await people()).getByLabel("Second name (surname)", { exact: true }).fill("draft");
  await personRow("QA adult two")
    .getByRole("button", { name: "Edit person", exact: true })
    .click();
  await expect((await people()).getByLabel("First name", { exact: true })).toHaveValue("QA");
  await expect((await people()).getByLabel("Second name (surname)", { exact: true })).toHaveValue(
    "adult two",
  );
  await portal
    .getByRole("button", {
      name: "Cancel player editing / add new player",
      exact: true,
    })
    .click();
  await expect((await people()).getByLabel("First name", { exact: true })).toHaveValue("");
  await expect(personRow("QA adult one")).toHaveCount(1);
  await expect(personRow("QA adult two")).toHaveCount(1);

  f = await people();
  await f.getByLabel("First name", { exact: true }).fill("QA");
  await f.getByLabel("Second name (surname)", { exact: true }).fill("junior");
  await f.getByLabel("Junior player", { exact: true }).check();
  await f.getByLabel("Date of birth", { exact: true }).fill("2015-03-01");
  await expect(
    f.getByLabel("Linked adult guardians (juniors only)"),
  ).toBeVisible();
  await expect
    .poll(() => f.evaluate((element) => element.checkValidity()))
    .toBe(false);
  await f
    .getByLabel("Linked adult guardians (juniors only)")
    .selectOption(["demo-admin"]);
  await save(f);
  await expect(portal).toContainText("QA junior");
  await expect(
    (await people()).getByLabel("Linked adult guardians (juniors only)"),
  ).toHaveCount(0);

  // New and renewed periods default to today, but unpaid records may clear the date.
  f = await form("Create membership period");
  await f
    .getByLabel("Player", { exact: true })
    .selectOption({ label: "QA adult one" });
  await f
    .getByLabel("Membership type", { exact: true })
    .selectOption({ label: "Synthetic QA type" });
  await f.getByLabel("Start (inclusive)", { exact: true }).fill("2026-11-16");
  await f.getByLabel("End (inclusive)", { exact: true }).fill("2027-02-15");
  await expect(
    f.getByLabel("Payment received date (required when amount is above zero)"),
  ).toHaveValue("2026-11-30");
  await f.getByLabel("Payment received date (required when amount is above zero)").fill("");
  await f.getByLabel("Person who received the payment or other details").fill("Unpaid synthetic test");
  await save(f);
  const periods = () =>
    portal
      .locator(".ops-row")
      .filter({
        has: page.getByRole("button", {
          name: "Renew membership",
          exact: true,
        }),
      });
  await expect(periods()).toHaveCount(2);
  const original = await periods().first().textContent();
  await periods()
    .first()
    .getByRole("button", { name: "Renew membership", exact: true })
    .click();
  f = await form("Renew membership period");
  await expect(
    f.getByLabel("Total amount received (€)", { exact: true }),
  ).toHaveValue("0");
  await expect(
    f.getByLabel("Payment received date (required when amount is above zero)"),
  ).toHaveValue("2026-11-30");
  await f.getByLabel("Payment received date (required when amount is above zero)").fill("");
  await f.getByLabel("Person who received the payment or other details").fill("Unpaid synthetic renewal");
  await f.getByRole("button", { name: "Save", exact: true }).click();
  await expect(periods()).toHaveCount(3);
  await expect(periods().first()).toHaveText(original);
  await expect(await form("Create membership period")).toBeVisible();
  await expect(
    (await form("Create membership period")).getByLabel("Player", { exact: true }),
  ).toHaveValue("");
  // Editing a retired type must not silently reactivate it.
  await form("Create or edit membership type");
  const typeRow = portal.locator(".ops-row").filter({ hasText: "Synthetic QA type" }).filter({ has: page.getByRole("button", { name: "Edit type", exact: true }) });
  await typeRow.getByRole("button", { name: "Retire", exact: true }).click();
  await expect(typeRow).toContainText("retired");
  await typeRow.getByRole("button", { name: "Edit type", exact: true }).click();
  f = await form("Create or edit membership type");
  await f.getByLabel("Name", { exact: true }).fill("Synthetic QA type edited");
  await save(f);
  await expect(typeRow).toContainText("retired");
}

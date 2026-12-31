import { expect as baseExpect } from "playwright/test";
const expect = baseExpect.configure({ timeout: 10000 });
// Called only by the synthetic-mode-guarded shared browser runner.
export async function checkShopWorkflows({
  page,
  appUrl,
  portal,
  tab,
  role,
  axe,
}) {
  console.log(
    "Browser: shop photos, outsider order, price reduction, manual payment, fulfilment and pause",
  );
  await page.goto(appUrl);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await role("demo-admin");
  await portal
    .getByRole("button", { name: "Reset synthetic workspace", exact: true })
    .click();
  const stored = () =>
    page.evaluate(() =>
      JSON.parse(localStorage.getItem("tti-operations-synthetic-v1")),
    );
  const save = async (f) => {
    const before = (await stored()).version;
    await f.getByRole("button", { name: "Save", exact: true }).click();
    await expect
      .poll(async () => (await stored()).version)
      .toBeGreaterThan(before);
    if (await f.count())
      await expect(
        f.getByRole("button", { name: "Save", exact: true }),
      ).toBeEnabled();
  };
  const form = (title) =>
    portal.getByRole("form", { name: title, exact: true });
  await tab("Management");
  await portal.getByLabel("Club shop", { exact: true }).check();
  await expect(portal.getByRole("status")).toContainText("Saved");
  await tab("Club shop");
  let f = form("Shop seller settings");
  const values = {
    "Seller name": "Synthetic Club seller",
    "Seller email": "seller@example.invalid",
    "Seller phone": "+3531234567",
    "Seller postal address": "Synthetic collection hall",
    "Collection instructions": "Collect at the club",
    "Order acceptance terms": "Request requires staff acceptance",
    "Cancellation and returns information":
      "Contact seller about cancellation and faulty goods",
    "Payment arrangements shared after acceptance":
      "Arrange bank transfer with seller",
  };
  for (const [label, value] of Object.entries(values))
    await f.getByLabel(label, { exact: true }).fill(value);
  await save(f);
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 120;
    c.height = 80;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#14532d";
    ctx.fillRect(0, 0, 120, 80);
    return c.toDataURL("image/png").split(",")[1];
  });
  await portal
    .getByLabel("Product photo", { exact: true })
    .setInputFiles({
      name: "synthetic-shirt.png",
      mimeType: "image/png",
      buffer: Buffer.from(png, "base64"),
    });
  await portal
    .getByRole("button", { name: "Upload product photo", exact: true })
    .click();
  await expect.poll(async () => (await stored()).shop.media.length).toBe(1);
  f = form("Create product");
  await f.getByLabel("Product name", { exact: true }).fill("QA shirt");
  await f
    .getByLabel("Product description", { exact: true })
    .fill("Synthetic training shirt");
  await f.getByLabel("Material / composition", { exact: true }).fill("Cotton");
  await f.getByLabel("Offer optional printed name", { exact: true }).check();
  await f.getByLabel("Offer optional printed number", { exact: true }).check();
  await f
    .getByLabel("Printing charge per item (€), zero if free", { exact: true })
    .fill("3");
  await f
    .getByLabel("Attached photos (maximum four)", { exact: true })
    .selectOption((await stored()).shop.media[0].id);
  await save(f);
  await portal
    .getByLabel("Manage product", { exact: true })
    .selectOption({ label: "QA shirt · draft" });
  f = form("Add variant");
  for (const [label, value] of Object.entries({
    "Variant label": "Medium blue",
    Size: "M",
    Colour: "Blue",
    "Current selling price (€)": "25",
    "Physical stock on hand (includes reserved items)": "2",
  }))
    await f.getByLabel(label, { exact: true }).fill(value);
  await save(f);
  await portal
    .getByRole("button", { name: "Publish product", exact: true })
    .click();
  await expect
    .poll(async () => (await stored()).shop.products[0].published)
    .toBe(true);
  await expect(
    portal.getByRole("img", { name: "QA shirt", exact: true }),
  ).toBeVisible();
  await axe("shop seller", { include: "#club-portal" });
  await page.evaluate(() => {
    const key = "tti-operations-synthetic-v1",
      s = JSON.parse(localStorage.getItem(key));
    s.people = s.people.filter((p) => p.id !== "demo-guest");
    localStorage.setItem(key, JSON.stringify(s));
    window.dispatchEvent(new Event("tti-local-change"));
  });
  await role("demo-guest");
  await tab("Club shop");
  await expect(
    portal.getByRole("button", { name: "Open club application", exact: true }),
  ).toHaveCount(0);
  await portal
    .getByLabel("Printed name for QA shirt", { exact: true })
    .fill("Alex");
  await portal
    .getByLabel("Printed number for QA shirt", { exact: true })
    .fill("007");
  await portal
    .getByRole("button", { name: "Add QA shirt to order", exact: true })
    .click();
  await expect(portal).toContainText("Number: 007");
  f = form("Submit order request");
  await f.getByLabel("Adult buyer name", { exact: true }).fill("Outside Buyer");
  for (const box of await f.getByRole("checkbox").all()) await box.check();
  await save(f);
  await expect(portal).toContainText("SHOP-");
  await expect.poll(async () => (await stored()).shop.orders.length).toBe(1);
  await expect
    .poll(async () =>
      (await stored()).people.some((p) => p.id === "demo-guest"),
    )
    .toBe(false);
  await axe("shop outside buyer", { include: "#club-portal" });
  await role("demo-admin");
  await tab("Club shop");
  await portal
    .getByLabel("Manage product", { exact: true })
    .selectOption({ label: "QA shirt · published" });
  await portal
    .getByLabel("Manage variant", { exact: true })
    .selectOption({ label: "Medium blue" });
  f = form("Edit variant price and stock");
  await f.getByLabel("Current selling price (€)", { exact: true }).fill("20");
  await save(f);
  await expect(
    f.getByLabel("Current selling price (€)", { exact: true }),
  ).toHaveValue("20");
  await expect
    .poll(async () => (await stored()).shop.orders[0].lines[0].unitPrice)
    .toBe(2500);
  await expect(
    portal.getByLabel("Option for QA shirt", { exact: true }),
  ).toContainText("€20.00");
  await portal
    .getByRole("button", { name: "Accept and reserve stock", exact: true })
    .click();
  await expect
    .poll(async () => (await stored()).shop.orders[0].status)
    .toBe("accepted");
  f = form("Record external payment");
  await f.getByLabel("Amount received (€)", { exact: true }).fill("28");
  await f
    .getByLabel("Unique payment reference", { exact: true })
    .fill("QA-transfer-1");
  await save(f);
  await portal
    .getByRole("button", { name: "Mark ready for collection", exact: true })
    .click();
  await expect
    .poll(async () => (await stored()).shop.orders[0].status)
    .toBe("ready");
  await portal
    .getByRole("button", {
      name: "Record collection / fulfilment",
      exact: true,
    })
    .click();
  await expect
    .poll(async () => (await stored()).shop.orders[0].status)
    .toBe("fulfilled");
  await expect
    .poll(async () => (await stored()).shop.products[0].variants[0].stock)
    .toBe(1);
  await tab("Management");
  await portal.getByLabel("Club shop", { exact: true }).uncheck();
  await expect(portal.getByRole("status")).toContainText("Saved");
  await role("demo-guest");
  await tab("Orders");
  await expect(
    portal.getByRole("region", { name: "Club shop catalogue", exact: true }),
  ).toHaveCount(0);
  await expect(portal).toContainText("fulfilled");
  await role("demo-player");
  await expect(
    portal
      .getByRole("navigation", { name: "Club workspace" })
      .getByRole("button", { name: "Orders", exact: true }),
  ).toHaveCount(0);
  await expect(portal).not.toContainText("Outside Buyer");
  await role("demo-admin");
  await portal
    .getByRole("button", { name: "Reset synthetic workspace", exact: true })
    .click();
  console.log(
    "PASS: shared shop workflow, private history and feature disablement (synthetic only)",
  );
}

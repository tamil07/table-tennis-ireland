// Public presentation only: loopback assets, intercepted fake-origin GETs, no hosted Auth or writes.
import assert from "node:assert/strict";
import { chromium, expect as baseExpect } from "playwright/test";
const expect = baseExpect.configure({ timeout: 10000 });
const address = process.env.APP_TEST_URL;
assert(
  address && ["127.0.0.1", "localhost"].includes(new URL(address).hostname),
  "Public test requires a loopback preview",
);
const fakeOrigin = "https://public-preview.invalid";
const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
let available = true;
const data = {
  name: "Public test club",
  appUrl: "https://app.example.invalid",
  memberAppUrl: null,
  features: { news: true, calendar: true, applications: true },
  tableBookingsEnabled: true,
  pages: [],
  events: [],
  privacy: "Published privacy contact",
  safeguarding: "Published safeguarding contact",
  policy: "Published management policy",
  plans: [
    {
      id: "zero",
      name: "Community option",
      price: 0,
      months: 1,
      entitlement: "Agreed free access",
    },
    {
      id: "cents",
      name: "Practice option",
      price: 1950,
      months: 3,
      entitlement: "Practice",
    },
  ],
  sessions: [],
  closures: [],
  timetable: {
    weekly: [
      {
        id: "mon",
        day: 1,
        start: "15:00",
        end: "17:00",
        title: "Changed Monday session",
        venue: "Public test hall",
        audience: "All players",
        capacity: 12,
        tables: 6,
        from: "2026-01-01",
        until: null,
        active: true,
      },
    ],
    overrides: [],
    holidays: [],
  },
};
try {
  await page.route("**/*", (route) => {
    const request = route.request(),
      url = new URL(request.url());
    if (url.origin === new URL(address).origin) return route.continue();
    if (
      url.origin === fakeOrigin &&
      url.pathname === "/functions/v1/club-public" &&
      request.method() === "GET"
    )
      return route.fulfill({
        status: available ? 200 : 503,
        contentType: "application/json",
        headers: { "access-control-allow-origin": "*" },
        body: JSON.stringify(available ? data : { error: "Unavailable" }),
      });
    return route.abort();
  });
  await page.clock.install({ time: Date.parse("2026-11-30T12:00:00Z") });
  await page.goto(address);
  await expect(page.locator("#sessions")).toContainText("15:00–17:00");
  await expect(page.locator(".next-session")).toContainText(
    "Today · 15:00–17:00",
  );
  await expect(page.locator("#membership")).toContainText("€0.00");
  await expect(page.locator("#membership")).toContainText("€19.50");
  await expect(page.locator("#membership")).not.toContainText("€190");
  data.plans = [];
  data.closures = [
    {
      id: "weather",
      start: Date.parse("2026-11-30T14:00:00Z"),
      end: Date.parse("2026-11-30T18:00:00Z"),
      reason: "Weather closure",
    },
  ];
  data.timetable.weekly[0].start = "16:00";
  await page.clock.runFor(61000);
  await expect(page.locator("#membership")).toContainText(
    "have not been published",
  );
  await expect(page.locator("#sessions")).toContainText("16:00–17:00");
  await expect(page.locator(".next-session")).not.toContainText("Today");
  await expect(page.locator("#closures")).toContainText("Weather closure");
  await expect
    .poll(() => page.locator("#club-structured-data").textContent())
    .toContain('"opens":"00:00"');
  available = false;
  await page.clock.runFor(61000);
  await expect(page.locator("#membership")).toContainText(
    "prices are unavailable",
  );
  await expect(page.locator("#sessions")).not.toContainText("16:00");
  available = true;
  await page.goto(`${address}/calendar`);
  const subscription = page.getByRole("link", {
    name: "iPhone, iPad and Mac: subscribe",
    exact: true,
  });
  await expect(subscription).toHaveAttribute(
    "href",
    /^webcal:\/\/public-preview\.invalid\/functions\/v1\/club-public\?club=.*&format=ics$/,
  );
  await expect(page.locator(".calendar-subscribe")).toContainText(
    "Calendar apps control refresh timing",
  );
  await page.goto(`${address}/policies`);
  await expect(page.locator("main")).toContainText(
    "Published management policy",
  );
  data.policy = "";
  await page.clock.runFor(61000);
  await expect(page.locator("main")).toContainText(
    "has not published the current club policy",
  );
  await expect(page.locator("main")).not.toContainText(
    "Published management policy",
  );
  await page.goto(`${address}/about`);
  await expect(page.locator("main")).not.toContainText("€190");
  await expect(page.locator("main")).not.toContainText("€100");
  await page.goto(`${address}/shop`);
  await expect(page.getByRole("heading", { name: "Page unavailable", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Shop", exact: true })).toHaveCount(0);
  data.features.shop = true;
  data.shop = { seller: { sellerName: "Public test seller", email: "seller@example.invalid", phone: "+353123456", address: "Collection hall", collection: "Collect at club", terms: "Staff acceptance required", returns: "Contact seller about cancellation", revision: 1 }, products: [{ id: "shirt", name: "Public test shirt", description: "Training apparel", category: "apparel", material: "Cotton", allowName: true, allowNumber: true, printingPrice: 300, imageIds: [], variants: [{ id: "medium", label: "Medium blue", size: "M", colour: "Blue", price: 2500, available: 2 }] }] };
  await page.clock.runFor(61000);
  await expect(page.getByRole("heading", { name: "Club shop", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Club shop catalogue", exact: true })).toContainText("€25.00");
  await expect(page.getByRole("link", { name: "Sign in or create an account to request this item", exact: true })).toHaveAttribute("href", /^\/#club=.*&view=shop$/);
  data.shop.products[0].variants[0].price = 2000;
  await page.clock.runFor(61000);
  await expect(page.getByRole("region", { name: "Club shop catalogue", exact: true })).toContainText("€20.00");
  data.features.shop = false; delete data.shop;
  await page.clock.runFor(61000);
  await expect(page.getByRole("region", { name: "Club shop catalogue", exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Shop", exact: true })).toHaveCount(0);
  assert.deepEqual(errors, []);
  console.log(
    "PASS: public timetable/closure refresh, exact/empty prices, outage handling, live feed links and published policies (fake origin only).",
  );
} finally {
  await browser.close();
}

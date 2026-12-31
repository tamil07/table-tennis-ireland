// Low-level smoke check; test:browser:local starts both clients automatically.
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
import { expect as baseExpect } from "playwright/test";
const expect = baseExpect.configure({ timeout: 10000 });
import { mkdirSync } from "node:fs";
import { checkMembershipForms } from "./membership-browser-check.mjs";
import { checkShopWorkflows } from "./shop-browser-check.mjs";
import { checkManagementWorkflows } from "./management-browser-check.mjs";
const BASE = Date.parse("2026-11-30T12:00:00Z");
const DAY = 86_400_000;
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const isoDay = (time) => new Date(time).toISOString().slice(0, 10);
const sessionStartFromChip = (label) => {
  const match = label.match(
    /\w{3}\s+(\d{1,2})\s+(\w{3})[\s\S]*?(\d{2}):(\d{2})/,
  );
  assert.ok(match, `Could not read session time from "${label}"`);
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const month = months.indexOf(match[2]);
  assert.notEqual(month, -1, `Could not read session month from "${label}"`);
  let year = new Date(BASE).getUTCFullYear();
  let start = Date.UTC(
    year,
    month,
    Number(match[1]),
    Number(match[3]),
    Number(match[4]),
  );
  if (start < BASE)
    start = Date.UTC(
      ++year,
      month,
      Number(match[1]),
      Number(match[3]),
      Number(match[4]),
    );
  return start;
};
let browser;
const label = (process.env.BROWSER_TEST_LABEL ?? "operations").replace(
  /[^a-z0-9-]/gi,
  "-",
);
let page;
let syntheticVerified = false;
let phase = "load synthetic portal";
const appUrl = process.env.APP_TEST_URL ?? "http://127.0.0.1:4173";
try {
  browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  page = await context.newPage();
  await page.clock.install({ time: BASE });
  const errors = [];
  const googleRequests = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    if (/(\.|^)(google\.com|gstatic\.com)$/.test(new URL(request.url()).hostname))
      googleRequests.push(request.url());
  });
  await page.goto(appUrl);
  const portal = page.locator("#club-portal");
  await expect(portal).toContainText(/Synthetic workspace/);
  syntheticVerified = true;
  await portal
    .getByRole("button", { name: "Reset synthetic workspace", exact: true })
    .click();
  const tab = async (name) => {
    phase = name;
    console.log(`Browser ${label}: ${phase}`);
    await portal
      .getByRole("navigation", { name: "Club workspace" })
      .getByRole("button", { name, exact: true })
      .click();
  };
  const form = async (name) => {
    const membershipArea = name === "Create or edit membership type" ? "Membership types" : ["Create membership period", "Correct membership period", "Renew membership period"].includes(name) ? "Membership periods" : name === "Add or edit a player" ? "Player records" : null;
    if (membershipArea) await portal.getByRole("navigation", { name: "Membership areas" }).getByRole("button", { name: membershipArea, exact: true }).click();
    const target = portal.getByRole("form", { name, exact: true });
    if (!(await target.isVisible())) {
      await portal
        .getByRole("button", { name, exact: true })
        .click();
    }
    await expect(target).toBeVisible();
    return target;
  };
  const save = async (target) => {
    await target.getByRole("button", { name: "Save", exact: true }).click();
    await expect(portal.getByRole("status")).toContainText(/Saved/);
  };
  const role = async (id) => {
    await portal.getByLabel("Preview role").selectOption(id);
    await expect(portal.getByLabel("Preview role")).toHaveValue(id);
  };
  const axe = async (name, options = {}) => {
    const original = page.viewportSize();
    for (const width of options.widths ?? [1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
      await page.emulateMedia({
        colorScheme: options.dark ? "dark" : "light",
        reducedMotion: "reduce",
      });
      const builder = new AxeBuilder({ page }).withTags(AXE_TAGS);
      if (options.include) builder.include(options.include);
      const results = await builder.analyze();
      const violations = results.violations.filter((violation) =>
        ["serious", "critical"].includes(violation.impact ?? ""),
      );
      const incompleteContrast = options.failIncompleteContrast
        ? results.incomplete.filter(
            (result) =>
              result.id === "color-contrast" &&
              result.nodes.some((node) =>
                ["serious", "critical"].includes(node.impact ?? "") &&
                !node.failureSummary?.includes("only non-text characters"),
              ),
          )
        : [];
      assert.equal(
        violations.length + incompleteContrast.length,
        0,
        `${name} (${width}px${options.dark ? ", dark" : ""})\n${violations
          .map(
            (violation) =>
              `${violation.id} [${violation.impact}]: ${violation.nodes
                .slice(0, 3)
                .map((node) => node.target.join(" "))
                .join(", ")}`,
          )
          .join("\n")}${incompleteContrast
          .map(
            (result) =>
              `color-contrast [incomplete]: ${result.nodes
                .slice(0, 3)
                .map((node) => node.target.join(" "))
                .join(", ")}`,
          )
          .join("\n")}`,
      );
    }
    await page.emulateMedia({
      colorScheme: "light",
      reducedMotion: "no-preference",
    });
    if (original) await page.setViewportSize(original);
  };
  phase = "overview";
  await expect(
    portal.getByRole("heading", { name: "Today at a glance", exact: true }),
  ).toBeVisible();
  await expect(portal).toContainText(/Sessions in the next 7 days/);
  if (await page.locator(".club-header").count()) {
    await expect(
      page.locator('script[type="application/ld+json"]'),
    ).toHaveCount(1);
    const builtHtml = await page.evaluate(() =>
      fetch("/").then((response) => response.text()),
    );
    assert.match(builtHtml, /openingHoursSpecification/);
    assert.equal(
      builtHtml.match(/type="application\/ld\+json"/g)?.length ?? 0,
      1,
    );
    await axe("website home");
    await axe("website home", { dark: true });
  }
  await axe("portal overview", { include: "#club-portal" });
  await tab("People & memberships");
  phase = "people search";
  const search = portal.getByLabel("Search people", { exact: true });
  await search.fill("zzz-no-such-person");
  await expect(portal).toContainText(/No people match that search/);
  await search.fill("");
  await expect(portal).not.toContainText(/No people match that search/);
  await axe("people and memberships", { include: "#club-portal" });
  let f = await form("Create or edit membership type");
  await f.getByLabel("Name", { exact: true }).fill("Synthetic QA type");
  await f.getByLabel("Duration in calendar months").fill("3");
  await f.getByLabel("Price (€)").fill("90");
  await save(f);
  for (const width of [1440, 1078, 360]) {
    await page.setViewportSize({ width, height: 844 });
    const toastBox = await portal.getByRole("status").boundingBox();
    assert.ok(
      toastBox &&
        toastBox.x >= 0 &&
        toastBox.x + toastBox.width <= width,
      `Toast escaped the ${width}px viewport`,
    );
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(portal).toContainText(/Synthetic QA type/);
  await checkMembershipForms({ page, portal, form, save });
  await tab("Management");
  const availability = portal.getByRole("article", { name: "Table booking availability" });
  await availability.getByRole("button", { name: "Pause table bookings", exact: true }).click();
  await expect(availability).toContainText("Paused");
  await role("demo-player");
  await tab("Table bookings");
  await expect(portal).toContainText("Table bookings are temporarily paused");
  await expect(portal.getByRole("button", { name: /^Book table / })).toHaveCount(0);
  await expect(portal.getByRole("button", { name: "Pause table bookings", exact: true })).toHaveCount(0);
  await role("demo-admin");
  await tab("Management");
  await availability.getByRole("button", { name: "Enable table bookings", exact: true }).click();
  await expect(availability).toContainText("Enabled");
  await tab("Sessions & hall");
  f = await form("Block the whole hall");
  const closureDay = isoDay(BASE + 46 * DAY);
  await f
    .getByLabel("Closure starts (Ireland local time)")
    .fill(`${closureDay}T10:00`);
  await f
    .getByLabel("Closure ends (Ireland local time)")
    .fill(`${closureDay}T11:00`);
  await f.getByLabel("Closure reason").fill("Synthetic closure");
  await save(f);
  await portal
    .getByRole("button", { name: "Reopen hall", exact: true })
    .click();
  let askDialog = page.getByRole("dialog", { name: "Reopen hall" });
  const reopenReason = askDialog.getByLabel(
    "Reason to reopen (cancelled bookings will not be restored) (required)",
  );
  await expect(reopenReason).toBeFocused();
  await reopenReason.fill("Synthetic reopen");
  await askDialog
    .getByRole("button", { name: "Reopen hall", exact: true })
    .click();
  await expect(askDialog).toBeHidden();
  await role("demo-player");
  await tab("Table bookings");
  const sessionChoices = portal.getByRole("navigation", {
    name: "Choose a session",
  });
  const selectedSessionChip = sessionChoices.getByRole("button").nth(1);
  await selectedSessionChip.click();
  const selectedSessionStart = sessionStartFromChip(
    await selectedSessionChip.innerText(),
  );
  const assertSeatLabelFits = async (label) => {
    await page.setViewportSize({ width: 320, height: 844 });
    const target = portal
      .locator(".booking-board__court span")
      .filter({ hasText: new RegExp(`^${label}$`) })
      .first();
    await expect(target).toBeVisible();
    const dimensions = await target.evaluate((element) => ({
      clientWidth: element.clientWidth,
      scrollWidth: element.scrollWidth,
      textOverflow: getComputedStyle(element).textOverflow,
    }));
    assert.ok(
      dimensions.scrollWidth <= dimensions.clientWidth &&
        dimensions.textOverflow !== "ellipsis",
      `${label} was truncated at 320px`,
    );
    await page.setViewportSize({ width: 1440, height: 1000 });
  };
  await expect(
    portal.getByRole("heading", { name: "Book a table", exact: true }),
  ).toBeVisible();
  await expect(
    portal.getByRole("button", { name: "Release place", exact: true }),
  ).toHaveCount(0);
  await axe("table booking player", { include: "#club-portal" });
  await axe("table booking player", {
    include: "#club-portal",
    dark: true,
  });
  const seat = portal.getByRole("button", {
    name: "Book table 7, left end",
    exact: true,
  });
  await assertSeatLabelFits("Book");
  await page.setViewportSize({ width: 390, height: 844 });
  const workspaceNavigation = portal.getByRole("navigation", {
    name: "Club workspace",
  });
  const workspaceMenu = portal.getByRole("button", {
    name: "Menu · Table bookings",
    exact: true,
  });
  await expect(workspaceMenu).toHaveAttribute("aria-expanded", "false");
  await expect(workspaceNavigation).toBeHidden();
  await workspaceMenu.click();
  await expect(workspaceMenu).toHaveAttribute("aria-expanded", "true");
  await expect(workspaceNavigation).toBeVisible();
  await workspaceNavigation
    .getByRole("button", { name: "Table bookings", exact: true })
    .click();
  await expect(workspaceMenu).toHaveAttribute("aria-expanded", "false");
  await expect(workspaceNavigation).toBeHidden();
  await expect(
    portal.getByRole("heading", { name: "Book a table", exact: true }),
  ).toBeVisible();
  const seatBox = await seat.boundingBox();
  assert.ok(
    seatBox && seatBox.width >= 44 && seatBox.height >= 44,
    `Booking seat touch target was ${seatBox?.width}×${seatBox?.height}`,
  );
  await page.setViewportSize({ width: 1440, height: 1000 });
  await seat.click();
  let bookingDialog = portal.getByRole("dialog");
  await expect(bookingDialog).toBeVisible();
  await expect(bookingDialog).toHaveAccessibleName("Book a table");
  await expect(bookingDialog.getByLabel("Player", { exact: true })).toBeFocused();
  await axe("booking dialog");
  await page.keyboard.press("Escape");
  await expect(bookingDialog).toBeHidden();
  await expect(seat).toBeFocused();
  await seat.click();
  bookingDialog = portal.getByRole("dialog");
  const bookPlace = bookingDialog.getByRole("button", {
    name: "Book place",
    exact: true,
  });
  const dialogCancel = bookingDialog.getByRole("button", {
    name: "Cancel",
    exact: true,
  });
  assert.notEqual(
    await bookPlace.evaluate((element) => getComputedStyle(element).backgroundColor),
    await dialogCancel.evaluate(
      (element) => getComputedStyle(element).backgroundColor,
    ),
  );
  await bookingDialog
    .getByLabel("Player", { exact: true })
    .selectOption("demo-junior");
  await bookPlace.click();
  await expect(
    bookingDialog.getByRole("button", {
      name: "Add to calendar",
      exact: true,
    }),
  ).toBeVisible();
  await bookingDialog
    .getByRole("button", { name: "Done", exact: true })
    .click();
  await expect(portal).toContainText(/Sam · linked child/);
  const myBookings = portal
    .getByRole("heading", { name: "My bookings", exact: true })
    .locator("..");
  const cancel = myBookings.getByRole("button", {
    name: "Cancel",
    exact: true,
  });
  await expect(cancel).toBeVisible();
  await cancel.click();
  await expect(myBookings).toContainText(/Cancel your place on/);
  const keep = myBookings.getByRole("button", {
    name: "Keep booking",
    exact: true,
  });
  await expect(keep).toBeFocused();
  await keep.click();
  await role("demo-admin");
  await axe("table booking admin", { include: "#club-portal" });
  await expect(
    portal.locator(".booking-board__table").filter({ hasText: "Table 7" }),
  ).toContainText("Sam");
  const deskToggle = portal.locator(".booking-board__desk-toggle");
  await expect(deskToggle).toHaveAccessibleName("Show session desk");
  await deskToggle.click();
  await expect(deskToggle).toHaveAccessibleName("Hide session desk");
  const desk = portal.locator("#booking-session-desk");
  const samDeskRow = desk.locator("article").filter({ hasText: "Sam" });
  await expect(samDeskRow).toContainText("Not checked in");
  await page.clock.setFixedTime(selectedSessionStart - 59 * 60_000);
  await page.clock.runFor(16_000);
  await samDeskRow
    .getByRole("button", { name: "Check in", exact: true })
    .click();
  await expect(samDeskRow).toContainText(/Checked in \d{2}:\d{2}/);
  await page.clock.setFixedTime(selectedSessionStart + 60_000);
  await page.clock.runFor(16_000);
  await expect(
    portal.getByRole("button", { name: /^Book as walk-in table / }).first(),
  ).toContainText("Walk-in");
  await assertSeatLabelFits("Walk-in");
  await role("demo-player");
  await assertSeatLabelFits("Ask desk");
  await role("demo-admin");
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    const overflowingSeats = await portal
      .locator(".booking-board__court button")
      .evaluateAll((buttons) =>
        buttons
          .filter((button) => button.scrollWidth > button.clientWidth)
          .map((button) => ({
            label: button.textContent?.trim(),
            clientWidth: button.clientWidth,
            scrollWidth: button.scrollWidth,
          })),
      );
    assert.deepEqual(
      overflowingSeats,
      [],
      `Seat label overflowed at ${width}px: ${JSON.stringify(overflowingSeats)}`,
    );
  }
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.clock.setFixedTime(BASE);
  await page.clock.runFor(16_000);
  const reschedule = await form("Move a booking to another session");
  const freePlaces = await reschedule.getByLabel("New place").locator("option").allTextContents();
  assert.ok(freePlaces.length > 0);
  assert.ok(
    freePlaces.every((label) =>
      /^Table (?:[1-9]|1[0-2]) · (?:left|right) end$/.test(label),
    ),
  );
  await portal
    .getByRole("button", { name: "Cancel place", exact: true })
    .click();
  await expect(seat).toBeVisible();
  const layout = portal.locator(".booking-board__layout-toggle");
  await expect(layout).toHaveAccessibleName("Edit table layout");
  await expect(layout).toHaveAttribute("aria-expanded", "false");
  await expect(
    portal.getByLabel("Table 7 allocation", { exact: true }),
  ).toBeHidden();
  await layout.click();
  await expect(layout).toHaveAttribute("aria-expanded", "true");
  await expect(layout).toHaveAccessibleName("Hide table layout");
  await expect(
    portal.getByLabel("Table 7 allocation", { exact: true }),
  ).toBeVisible();
  for (let table = 7; table <= 12; table++)
    await portal
      .getByLabel(`Table ${table} allocation`, { exact: true })
      .selectOption("coaching");
  await role("demo-player");
  await expect(
    portal.getByRole("heading", { name: "Session full", exact: true }),
  ).toBeVisible();
  f = await form("Join the waiting list");
  await f.getByLabel("Player", { exact: true }).selectOption("demo-junior");
  await f
    .getByRole("button", { name: "Join the waiting list", exact: true })
    .click();
  await expect(portal).toContainText(/You're #1 on the waiting list/);
  await role("demo-player");
  await tab("Attendance");
  await portal
    .getByLabel("Session", { exact: true })
    .selectOption("demo-current");
  f = await form("Mark attendance");
  await f.getByLabel("Player", { exact: true }).selectOption("demo-junior");
  await f.getByLabel("This person is physically at the club").check();
  await save(f);
  await expect(portal).toContainText(/1 visits/);
  await tab("Matches");
  f = await form("Start or log a match");
  await f
    .getByLabel("Side one (one singles player or two doubles players)")
    .selectOption(["demo-player"]);
  await f
    .getByLabel("Side two", { exact: true })
    .selectOption(["demo-opponent"]);
  await f.getByLabel("Best of 1/3/5/7").fill("3");
  await save(f);
  await portal.getByRole("button", { name: /^Score match / }).first().click();
  f = portal.locator("form").filter({ hasText: "Game scores:" }).first();
  await f
    .getByLabel("Game scores: 11-7, 9-11, 12-10 (drafts may be partial)")
    .fill("11-6, 11-8");
  await save(f);
  await expect(portal).toContainText(/awaiting review/);
  f = await form("Private reflection · Player / parent");
  await f.getByLabel("Needs work", { exact: true }).selectOption(["backhand"]);
  await f
    .getByLabel("Personal observation (up to 2000 characters)")
    .fill("Synthetic private reflection");
  await save(f);
  await role("demo-opponent");
  await expect(
    portal.getByText("Synthetic private reflection", { exact: true }),
  ).toHaveCount(0);
  await portal
    .getByRole("button", { name: "Approve result", exact: true })
    .click();
  await expect(portal).toContainText(/confirmed/);
  await role("demo-coach");
  await tab("Coaching");
  await expect(portal).toContainText(/1 reporting players/);
  await role("demo-admin");
  await tab("Tournaments");
  f = await form("Create tournament or external event");
  await f.getByLabel("Event name").fill("Synthetic desk cup");
  await f.getByLabel("Event date").fill(isoDay(BASE));
  await f.getByLabel("Internal session").selectOption("demo-current");
  await f
    .getByLabel("Players (doubles pairs follow the roster order shown)")
    .selectOption(["demo-player", "demo-opponent"]);
  await save(f);
  const tournament = portal
    .locator("article")
    .filter({ hasText: "Synthetic desk cup" })
    .first();
  await tournament
    .getByRole("button", { name: "published", exact: true })
    .click();
  await expect(tournament).toContainText(/published/);
  await tournament
    .getByRole("button", { name: "in progress", exact: true })
    .click();
  askDialog = page.getByRole("dialog", { name: "Start tournament" });
  await expect(
    askDialog.getByRole("button", { name: "Go back", exact: true }),
  ).toBeFocused();
  await askDialog
    .getByRole("button", { name: "Start tournament", exact: true })
    .click();
  await expect(askDialog).toBeHidden();
  phase = "timetable deep link";
  await page.evaluate(() => {
    location.hash = "#view=timetable";
  });
  await expect(
    portal.getByRole("heading", { name: "Weekly timetable", exact: true }),
  ).toBeVisible();
  if (await page.locator(".ticker").count()) {
    phase = "website ticker control";
    const pause = page.getByRole("button", {
      name: "Pause scrolling banner",
      exact: true,
    });
    await expect(pause).toHaveAttribute("aria-pressed", "false");
    await pause.click();
    const play = page.getByRole("button", {
      name: "Play scrolling banner",
      exact: true,
    });
    await expect(play).toHaveAttribute("aria-pressed", "true");
    await play.click();
    await expect(pause).toHaveAttribute("aria-pressed", "false");
  }
  if (await page.locator(".map-placeholder").count()) {
    phase = "click-to-load map";
    assert.deepEqual(googleRequests, []);
    const map = page.locator(".map-placeholder").first();
    await map.getByRole("button", { name: "Show map", exact: true }).click();
    await expect(
      map.locator('iframe[src^="https://www.google.com/maps?"]'),
    ).toBeVisible();
  }
  const closeMessage = portal.getByRole("button", {
    name: "Close message",
    exact: true,
  });
  if (await closeMessage.isVisible()) await closeMessage.click();
  phase = "workspace visual review";
  const reviewTabs = [
    ["overview", "Overview"],
    ["people", "People & memberships"],
    ["booking", "Table bookings"],
    ["attendance", "Attendance"],
    ["sessions", "Sessions & hall"],
    ["timetable", "Timetable"],
    ["matches", "Matches"],
    ["tournaments", "Tournaments"],
    ["coaching", "Coaching"],
    ["communications", "Messages"],
    ["management", "Management"],
  ];
  mkdirSync("/tmp/ux/review", { recursive: true });
  for (const scheme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width === 1440 ? 1000 : 844 });
      for (const [id, name] of reviewTabs) {
        const nav = portal.getByRole("navigation", { name: "Club workspace" });
        if (width === 390 && !(await nav.isVisible()))
          await portal.locator(".ops-mobile-menu").click();
        await nav.getByRole("button", { name, exact: true }).click();
        if (
          width === 1440 ||
          ["overview", "people", "booking"].includes(id)
        )
          await axe(`admin ${name} ${scheme} ${width}px`, {
            include: "#club-portal",
            dark: scheme === "dark",
            widths: [width],
            failIncompleteContrast: true,
          });
        await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
        await page.setViewportSize({ width, height: width === 1440 ? 1000 : 844 });
        await portal.screenshot({
          path: `/tmp/ux/review/${scheme}-${width}-${id}.png`,
        });
      }
    }
  }
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  phase = "desktop/mobile layout";
  mkdirSync("test-results", { recursive: true });
  await portal.screenshot({ path: `test-results/${label}-desktop.png` });
  const publicHeader = (await page.locator(".club-header").count()) > 0;
  const layoutWidths = publicHeader ? [390, 360, 320, 480, 481, 640, 641, 768, 1024, 1280, 1281, 1360, 1361, 1440] : [390, 360, 320];
  for (const width of layoutWidths) {
    await page.setViewportSize({ width, height: publicHeader && width === 320 ? 568 : 844 });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
    );
    if (await page.locator(".club-header").count()) {
      for (const control of await page.locator(".club-header").locator("a, button").all()) {
        if (!(await control.isVisible())) continue;
        const bounds = await control.boundingBox();
        assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= width, `Header control clipped at ${width}px`);
      }
      if (width === 320) {
        await page.getByRole("button", { name: "Open menu", exact: true }).click();
        const join = page.getByRole("navigation", { name: "Main navigation" }).getByRole("link", { name: "Join the club", exact: true });
        await join.scrollIntoViewIfNeeded();
        const bounds = await join.boundingBox();
        assert.ok(bounds && bounds.y >= 0 && bounds.y + bounds.height <= 568, "Join is clipped on a short phone");
        await page.keyboard.press("Escape");
      }
    }
    if (width === 390) {
      await page.screenshot({ path: `test-results/${label}-mobile.png` });
      if (await page.locator(".club-header").count()) {
        phase = "website mobile menu";
        const menu = page.getByRole("button", { name: "Open menu" });
        const link = page
          .getByRole("navigation", { name: "Main navigation" })
          .getByRole("link", { name: "Sessions", exact: true });
        await expect(link).toBeHidden();
        await menu.click();
        // The current public menu groups session links under the Play disclosure.
        await page.getByRole("navigation", { name: "Main navigation" })
          .getByRole("button", { name: "Play", exact: true }).click();
        await expect(link).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(link).toBeHidden();
      }
    }
  }
  if (await page.locator(".club-header").count()) {
    phase = "public event detail";
    await page.goto(`${appUrl}/events`);
    const eventLink = page.getByRole("link", {
      name: "2025 National Junior Classifications",
      exact: true,
    });
    await eventLink.first().click();
    await expect(page).toHaveURL(/\/events\/2025-national-junior-classifications$/);
    await expect(
      page.getByRole("heading", {
        name: "2025 National Junior Classifications",
        exact: true,
      }),
    ).toBeVisible();
    await expect(page).toHaveTitle(/2025 National Junior Classifications/);
    await axe("public event detail");
    await page
      .getByRole("link", { name: "Back to the events list", exact: true })
      .click();
    await expect(page).toHaveURL(/\/events$/);
    await page.goto(`${appUrl}/events/not-a-real-event`);
    await expect(
      page.getByRole("heading", { name: "Event not found", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Back to the events list", exact: true }),
    ).toBeVisible();
  }
  await checkManagementWorkflows({ page, appUrl, portal, tab, role, form, save, axe });
  await checkShopWorkflows({ page, appUrl, portal, tab, role, axe });
  // Hold a synthetic staff response across an account switch. Never use live accounts.
  await role("demo-admin");
  await portal.getByRole("button", { name: "Reset synthetic workspace", exact: true }).click();
  await tab("Attendance");
  await portal.getByLabel("Session", { exact: true }).first().selectOption("demo-current");
  await expect(portal.getByRole("button", { name: "Display venue QR (90 seconds)", exact: true })).toBeEnabled();
  await page.evaluate(() => {
    const original = crypto.subtle.digest.bind(crypto.subtle);
    crypto.subtle.digest = (...args) => new Promise((resolve, reject) => {
      crypto.subtle.digest = original;
      window.__releaseStaffResponse = () => original(...args).then(resolve, reject);
    });
  });
  await portal.getByRole("button", { name: "Display venue QR (90 seconds)", exact: true }).click();
  await expect.poll(() => page.evaluate(() => typeof window.__releaseStaffResponse)).toBe("function");
  await role("demo-player");
  await page.evaluate(() => window.__releaseStaffResponse());
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("tti-operations-synthetic-v1")).challenges.length)).toBeGreaterThan(0);
  await expect(portal.getByRole("status")).toHaveCount(0);
  await page.evaluate(() => { location.hash = "view=people"; });
  // Names belong to the permitted club roster; another person's private email does not.
  await expect(portal.locator(".ops-row").filter({ hasText: "demo-admin@example.invalid" })).toHaveCount(0);
  await expect(portal.getByRole("img", { name: "Venue attendance QR; expires within 90 seconds", exact: true })).toHaveCount(0);
  await page.clock.setFixedTime(Date.parse("2027-01-01T12:00:00Z"));
  await page.goto(appUrl);
  await role("demo-admin");
  await tab("Sessions & hall");
  await expect(portal.getByRole("combobox", { name: "Year", exact: true })).toHaveValue("2027");
  assert.deepEqual(errors, []);
  console.log(
    "PASS: catalogue, instant guardian booking, staff cancellation, attendance/report, scoring, reflection privacy, opponent review, coaching aggregate and mobile layout.",
  );
} catch (error) {
  if (syntheticVerified && page) {
    mkdirSync("test-results", { recursive: true });
    await page
      .screenshot({ path: `test-results/${label}-failure.png`, fullPage: true })
      .catch(() => {});
  }
  const message = `${label} / ${phase}: ${error.message}`;
  if (process.env.GITHUB_ACTIONS)
    console.error(
      `::error::${message.slice(0, 3500).replaceAll("%", "%25").replaceAll("\r", "%0D").replaceAll("\n", "%0A")}`,
    );
  throw error;
} finally {
  await browser?.close();
}

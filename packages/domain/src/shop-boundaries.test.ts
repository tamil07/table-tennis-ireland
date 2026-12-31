import { describe, expect, it } from "vitest";
import {
  applyClubCommand,
  clubView,
  featureEnabled,
  upgradeClubState,
  type ClubState,
  type Principal,
} from "./operations";
import { demoClub } from "./operations-demo";
const now = Date.parse("2027-01-04T12:00:00Z");
const owner: Principal = {
  id: "demo-admin",
  email: "demo-admin@example.invalid",
  verified: true,
  emailVerified: true,
};
const buyer: Principal = {
  id: "outside-buyer",
  email: "PRIVATE-BUYER@example.invalid",
  verified: true,
  emailVerified: true,
};
let n = 0;
const run = (
  s: ClubState,
  type: string,
  data: Record<string, unknown>,
  actor = owner,
  id = `shop-boundary-${++n}`,
) => applyClubCommand(s, actor, { id, type, data }, now);
function configured() {
  let s = run(demoClub(now), "feature_settings", {
    feature: "shop",
    enabled: true,
  });
  s = run(s, "shop_settings", {
    sellerName: "Club seller",
    email: "seller@example.invalid",
    phone: "+3531234567",
    address: "Club address",
    collection: "Collect at club",
    terms: "Staff confirmation required",
    returns: "Contact the club",
    paymentInstructions: "Contact seller",
    reservationHours: 72,
  });
  s = run(s, "shop_product", {
    product: "shirt",
    name: "Shirt",
    description: "Apparel",
    category: "apparel",
    material: "Cotton",
    allowName: true,
    printingPrice: 0,
    imageIds: [],
  });
  s = run(s, "shop_variant", {
    product: "shirt",
    variant: "m",
    label: "Medium blue",
    size: "M",
    colour: "Blue",
    price: 2500,
    stock: 2,
  });
  return run(s, "shop_publish", { product: "shirt", published: true });
}
const orderData = (s: ClubState) => ({
  name: "Adult buyer",
  adult: true,
  consent: true,
  personalisationApproved: true,
  termsRevision: s.shop!.settings.revision,
  lines: [
    {
      product: "shirt",
      variant: "m",
      quantity: 1,
      expectedPrice: 2500,
      expectedPrintingPrice: 0,
      printedName: "PRIVATE-PRINT",
    },
  ],
});
describe("shop canonical boundaries", () => {
  it("keeps the new feature off for historical clubs while keeping existing feature defaults", () => {
    const s = demoClub(now);
    expect(featureEnabled(s, "shop")).toBe(false);
    expect(featureEnabled(s, "news")).toBe(true);
    expect(() =>
      run(
        s,
        "feature_settings",
        { feature: "shop", enabled: true },
        { ...owner, id: "demo-player" },
      ),
    ).toThrow(/access permission/);
  });
  it("allows outsiders to order without creating a player and preserves request idempotency", () => {
    let s = configured();
    const command = {
      id: "same-order",
      type: "shop_request",
      data: orderData(s),
    };
    s = applyClubCommand(s, buyer, command, now);
    expect(s.people.some((p) => p.id === buyer.id)).toBe(false);
    expect(s.shop!.orders).toHaveLength(1);
    expect(applyClubCommand(s, buyer, command, now).shop!.orders).toHaveLength(
      1,
    );
    expect(
      s.notices.some((m) => m.to === buyer.id && m.kind === "shop_order"),
    ).toBe(true);
  });
  it("redacts buyer orders and shop audit details from unrelated accounts and non-shop managers", () => {
    const s = run(configured(), "shop_request", orderData(configured()), buyer);
    for (const actor of ["unrelated", "demo-coach", "demo-player"]) {
      const view = clubView(s, actor);
      expect(view.shop!.orders).toEqual([]);
      expect(JSON.stringify(view)).not.toContain(buyer.email);
      expect(JSON.stringify(view)).not.toContain("PRIVATE-PRINT");
    }
    expect(clubView(s, buyer.id).shop!.orders).toHaveLength(1);
  });
  it("enforces disabling and current seller revocation server-side, retaining private history", () => {
    let s = configured();
    s = run(s, "shop_request", orderData(s), buyer);
    s = run(s, "feature_settings", { feature: "shop", enabled: false });
    expect(() => run(s, "shop_request", orderData(s), buyer)).toThrow(
      /unavailable/,
    );
    expect(clubView(s, buyer.id).shop!.orders).toHaveLength(1);
    s.grants["demo-coach"] = ["shop"];
    s = run(
      s,
      "shop_product",
      {
        product: "shirt",
        name: "Updated",
        description: "Apparel",
        category: "apparel",
        material: "Cotton",
        printingPrice: 0,
        imageIds: [],
      },
      { ...owner, id: "demo-coach" },
    );
    s.grants["demo-coach"] = [];
    expect(() =>
      run(
        s,
        "shop_publish",
        { product: "shirt", published: false },
        { ...owner, id: "demo-coach" },
      ),
    ).toThrow(/shop permission/);
  });
  it("refuses malformed explicit shop data instead of resetting order history", () => {
    const s = demoClub(now);
    (s as unknown as { shop: unknown }).shop = { bad: true };
    expect(() => upgradeClubState(s)).toThrow(/shop/);
  });
});
it("refuses an order id reused by another account without granting ownership", () => {
  let s = configured();
  const d = orderData(s);
  s = run(s, "shop_request", d, buyer, "shared-id");
  expect(() =>
    run(
      s,
      "shop_request",
      d,
      { ...buyer, id: "second-buyer", email: "second@example.invalid" },
      "shared-id",
    ),
  ).toThrow(/identifier/);
});
it("reopens shared shop work for a return request after fulfilment", () => {
  let s = configured();
  s = run(s, "shop_request", orderData(s), buyer);
  const id = s.shop!.orders[0].id;
  s = run(s, "shop_accept", { order: id });
  s = run(s, "shop_payment", {
    order: id,
    amount: 2500,
    date: "2027-01-04",
    method: "bank",
    reference: "return-test",
  });
  s = run(s, "shop_ready", { order: id });
  s = run(s, "shop_fulfil", { order: id });
  expect(s.work.find((w) => w.id === `shop:${id}`)?.state).toBe("resolved");
  s = run(s, "shop_cancel", { order: id, reason: "Return requested" }, buyer);
  expect(s.work.find((w) => w.id === `shop:${id}`)?.state).toBe("open");
});

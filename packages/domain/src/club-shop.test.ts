import { describe, expect, it } from "vitest";
import {
  shopTransition,
  newShop,
  publicShop,
  privateShop,
  stockAvailable,
  orderBalance,
  validateShop,
  type Shop,
  type ShopContext,
} from "./club-shop";
const now = Date.parse("2027-01-04T12:00:00Z");
const seller = {
  id: "seller",
  email: "seller@example.invalid",
  verified: true,
  emailVerified: true,
};
const buyer = {
  id: "outside-buyer",
  email: "buyer@example.invalid",
  verified: true,
  emailVerified: true,
};
const context: ShopContext = {
  club: "club-id",
  enabled: true,
  seller: true,
  junior: false,
};
let sequence = 0;
const run = (
  shop: Shop | undefined,
  type: string,
  data: Record<string, unknown>,
  staff = true,
  at = now,
) =>
  shopTransition(
    shop,
    staff ? seller : buyer,
    { id: `shop-${++sequence}`, type, data },
    at,
    { ...context, seller: staff },
  ).shop;
function prepared(stock = 1) {
  let shop = run(undefined, "shop_settings", {
    sellerName: "Club seller",
    email: seller.email,
    phone: "+3531234567",
    address: "Club address",
    collection: "Collect at the club",
    terms: "Order requests require staff acceptance",
    returns: "Contact the club about cancellation and faulty goods",
    paymentInstructions: "Arrange payment with the seller",
    reservationHours: 72,
  });
  shop = run(shop, "shop_product", {
    product: "shirt",
    name: "Club shirt",
    description: "Club apparel",
    category: "apparel",
    material: "Cotton",
    allowName: true,
    allowNumber: true,
    printingPrice: 300,
    imageIds: [],
  });
  shop = run(shop, "shop_variant", {
    product: "shirt",
    variant: "blue-m",
    label: "Medium blue",
    size: "M",
    colour: "Blue",
    price: 2500,
    stock,
    active: true,
  });
  shop = run(shop, "shop_publish", { product: "shirt", published: true });
  return shop;
}
const request = (shop: Shop, name = "", number = "") =>
  run(
    shop,
    "shop_request",
    {
      name: "Adult Buyer",
      adult: true,
      consent: true,
      termsRevision: shop.settings.revision,
      personalisationApproved: true,
      lines: [
        {
          product: "shirt",
          variant: "blue-m",
          quantity: 1,
          expectedPrice: 2500,
          expectedPrintingPrice: 300,
          printedName: name,
          printedNumber: number,
        },
      ],
    },
    false,
  );
const last = (shop: Shop) => shop.orders.at(-1)!;

describe("club-only shop business rules", () => {
  it("does not invent products and refuses orders when disabled, even with a stale catalogue", () => {
    expect(newShop().products).toEqual([]);
    const shop = prepared();
    expect(() =>
      shopTransition(
        shop,
        buyer,
        { id: "off", type: "shop_request", data: {} },
        now,
        { ...context, enabled: false, seller: false },
      ),
    ).toThrow(/unavailable|disabled/i);
    expect(publicShop(shop, false, now)).toBeNull();
  });
  it("requires current seller authority and explicit seller setup before publication", () => {
    const shop = prepared();
    expect(() =>
      run(
        shop,
        "shop_variant",
        { product: "shirt", variant: "blue-m", price: 100 },
        false,
      ),
    ).toThrow(/permission/i);
    expect(() =>
      run(newShop(), "shop_publish", { product: "shirt", published: true }),
    ).toThrow();
  });
  it("accepts a verified adult outsider but refuses unverified accounts and juniors", () => {
    const shop = prepared();
    expect(last(request(shop)).buyer).toBe(buyer.id);
    for (const [actor, ctx] of [
      [
        { ...buyer, emailVerified: false },
        { ...context, seller: false },
      ],
      [buyer, { ...context, seller: false, junior: true }],
    ] as const)
      expect(() =>
        shopTransition(
          shop,
          actor,
          { id: "bad", type: "shop_request", data: {} },
          now,
          ctx,
        ),
      ).toThrow();
  });
  it("retains exact name/number/variant and applies the configured per-item printing charge", () => {
    const shop = request(prepared(), "Alex", "007");
    expect(last(shop).lines[0]).toMatchObject({
      printedName: "Alex",
      printedNumber: "007",
      size: "M",
      colour: "Blue",
      material: "Cotton",
      unitPrice: 2500,
      printingPrice: 300,
    });
    expect(last(shop).total).toBe(2800);
    expect(last(shop).status).toBe("requested");
    expect(stockAvailable(shop, "shirt", "blue-m", now)).toBe(1);
  });
  it("publishes a reduced current price, rejects a stale quote and retains old order prices", () => {
    let shop = request(prepared());
    const snapshot = structuredClone(last(shop));
    shop = run(shop, "shop_variant", {
      product: "shirt",
      variant: "blue-m",
      label: "Medium blue",
      size: "M",
      colour: "Blue",
      price: 2000,
      stock: 1,
      active: true,
    });
    expect(publicShop(shop, true, now)!.products[0].variants[0].price).toBe(
      2000,
    );
    expect(last(shop)).toEqual(snapshot);
    expect(() => request(shop)).toThrow(/price.*changed|quote/i);
    expect(shop.products[0].variants[0].prices.map((p) => p.price)).toEqual([
      2500, 2000,
    ]);
  });
  it("reserves stock only at acceptance and prevents a second acceptance overselling", () => {
    let shop = request(request(prepared()));
    const first = shop.orders[0].id,
      second = shop.orders[1].id;
    shop = run(shop, "shop_accept", { order: first });
    expect(stockAvailable(shop, "shirt", "blue-m", now)).toBe(0);
    expect(() => run(shop, "shop_accept", { order: second })).toThrow(/stock/i);
    shop = run(
      shop,
      "shop_cancel",
      { order: first, reason: "Changed mind" },
      false,
    );
    expect(stockAvailable(shop, "shirt", "blue-m", now)).toBe(1);
    expect(run(shop, "shop_accept", { order: second }).orders[1].status).toBe(
      "accepted",
    );
  });
  it("records partial/full external receipts and rejects overpayment, duplicates and buyer confirmation", () => {
    let shop = request(prepared());
    const id = last(shop).id;
    shop = run(shop, "shop_accept", { order: id });
    expect(() =>
      run(
        shop,
        "shop_payment",
        {
          order: id,
          amount: 2500,
          date: "2027-01-04",
          reference: "bank-1",
          method: "bank",
        },
        false,
      ),
    ).toThrow(/permission/i);
    shop = run(shop, "shop_payment", {
      order: id,
      amount: 1000,
      date: "2027-01-04",
      reference: "bank-1",
      method: "bank",
    });
    expect(orderBalance(last(shop))).toMatchObject({ paid: 1000, due: 1500 });
    expect(() =>
      run(shop, "shop_payment", {
        order: id,
        amount: 1000,
        date: "2027-01-04",
        reference: "bank-1",
        method: "bank",
      }),
    ).toThrow(/duplicate|already/i);
    expect(() => run(shop, "shop_ready", { order: id })).toThrow(/payment/i);
    expect(() =>
      run(shop, "shop_payment", {
        order: id,
        amount: 1600,
        date: "2027-01-04",
        reference: "bank-2",
        method: "cash",
      }),
    ).toThrow(/amount|outstanding/i);
    shop = run(shop, "shop_payment", {
      order: id,
      amount: 1500,
      date: "2027-01-04",
      reference: "bank-2",
      method: "cash",
    });
    shop = run(shop, "shop_ready", { order: id });
    shop = run(shop, "shop_fulfil", { order: id });
    expect(last(shop).status).toBe("fulfilled");
    expect(shop.products[0].variants[0].stock).toBe(0);
    expect(() => run(shop, "shop_fulfil", { order: id })).toThrow();
  });
  it("expires an unpaid reservation once without losing the order or stock", () => {
    let shop = request(prepared());
    shop = run(shop, "shop_accept", { order: last(shop).id });
    const expired = run(shop, "shop_expire", {}, true, now + 73 * 3600000);
    expect(last(expired).status).toBe("expired");
    expect(stockAvailable(expired, "shirt", "blue-m", now + 73 * 3600000)).toBe(
      1,
    );
    expect(
      run(expired, "shop_expire", {}, true, now + 74 * 3600000).orders,
    ).toEqual(expired.orders);
  });
  it("keeps paid cancellation/refund separate from stock returns and bounds refunds", () => {
    let shop = request(prepared());
    const id = last(shop).id;
    shop = run(shop, "shop_accept", { order: id });
    shop = run(shop, "shop_payment", {
      order: id,
      amount: 2500,
      date: "2027-01-04",
      reference: "bank",
      method: "bank",
    });
    shop = run(shop, "shop_ready", { order: id });
    shop = run(shop, "shop_fulfil", { order: id });
    shop = run(
      shop,
      "shop_cancel",
      { order: id, reason: "Return requested" },
      false,
    );
    expect(last(shop).cancelRequested).toBe(true);
    shop = run(shop, "shop_resolve_cancel", {
      order: id,
      approve: true,
      reason: "Return accepted",
    });
    shop = run(shop, "shop_refund", {
      order: id,
      amount: 2500,
      date: "2027-01-04",
      reference: "refund-1",
      method: "bank",
      reason: "Returned",
    });
    expect(orderBalance(last(shop)).paid).toBe(0);
    expect(shop.products[0].variants[0].stock).toBe(0);
    expect(() =>
      run(shop, "shop_refund", {
        order: id,
        amount: 1,
        date: "2027-01-04",
        reference: "refund-2",
        method: "bank",
        reason: "More",
      }),
    ).toThrow();
    shop = run(shop, "shop_return_stock", {
      order: id,
      line: 0,
      quantity: 1,
      reason: "Inspected",
    });
    expect(shop.products[0].variants[0].stock).toBe(1);
    expect(() =>
      run(shop, "shop_return_stock", {
        order: id,
        line: 0,
        quantity: 1,
        reason: "Again",
      }),
    ).toThrow();
  });
  it("keeps outsider orders private after disablement and never publishes personalisation", () => {
    const shop = request(prepared(), "PRIVATE-NAME", "007");
    expect(JSON.stringify(publicShop(shop, true, now))).not.toContain(
      "PRIVATE-NAME",
    );
    expect(
      privateShop(shop, "another-account", false, false, now).orders,
    ).toEqual([]);
    const own = privateShop(shop, buyer.id, false, false, now);
    expect(own.orders).toHaveLength(1);
    expect(own.products).toEqual([]);
  });
});

describe("shop transition review regressions", () => {
  it("supports different printed names in one size/colour and validates their combined stock", () => {
    const base = request(prepared(2), "Alex");
    const line = {
      product: "shirt",
      variant: "blue-m",
      quantity: 1,
      expectedPrice: 2500,
      expectedPrintingPrice: 300,
    };
    const data = {
      name: "Adult",
      adult: true,
      consent: true,
      personalisationApproved: true,
      termsRevision: base.settings.revision,
      lines: [
        { ...line, printedName: "Alex" },
        { ...line, printedName: "Sam" },
      ],
    };
    let shop = run(base, "shop_request", data, false);
    shop = run(shop, "shop_accept", { order: last(shop).id });
    expect(stockAvailable(shop, "shirt", "blue-m", now)).toBe(0);
    const onlyOne = prepared(1);
    expect(() => run(onlyOne, "shop_request", data, false)).toThrow(/stock/i);
  });
  it("does not expire a no-payment-due order or invent a receipt", () => {
    let shop = prepared();
    shop = run(shop, "shop_variant", {
      product: "shirt",
      variant: "blue-m",
      label: "Free",
      size: "M",
      colour: "Blue",
      price: 0,
      stock: 1,
      active: true,
    });
    shop = run(
      shop,
      "shop_request",
      {
        name: "Adult",
        adult: true,
        consent: true,
        termsRevision: shop.settings.revision,
        lines: [
          {
            product: "shirt",
            variant: "blue-m",
            quantity: 1,
            expectedPrice: 0,
            expectedPrintingPrice: 300,
          },
        ],
      },
      false,
    );
    const id = last(shop).id;
    shop = run(shop, "shop_accept", { order: id });
    shop = run(shop, "shop_expire", {}, true, now + 74 * 3600000);
    expect(last(shop).status).toBe("accepted");
    shop = run(shop, "shop_ready", { order: id }, true, now + 74 * 3600000);
    expect(last(shop).receipts).toEqual([]);
  });
  it("does not display a cancelled order as money still owed", () => {
    let shop = request(prepared());
    const id = last(shop).id;
    shop = run(
      shop,
      "shop_cancel",
      { order: id, reason: "Changed mind" },
      false,
    );
    expect(orderBalance(last(shop)).due).toBe(0);
  });
  it("can correct a misrecorded receipt without deleting its original history", () => {
    let shop = request(prepared());
    const id = last(shop).id;
    shop = run(shop, "shop_accept", { order: id });
    shop = run(shop, "shop_payment", {
      order: id,
      amount: 1000,
      date: "2027-01-04",
      reference: "mistyped",
      method: "bank",
    });
    const receipt = last(shop).receipts[0].id;
    shop = run(shop, "shop_reverse_receipt", {
      order: id,
      receipt,
      reason: "Wrong account reference; not a refund",
    });
    expect(last(shop).receipts).toHaveLength(2);
    expect(last(shop).receipts[0].reference).toBe("mistyped");
    expect(orderBalance(last(shop)).paid).toBe(0);
    expect(() =>
      run(shop, "shop_reverse_receipt", {
        order: id,
        receipt,
        reason: "Again",
      }),
    ).toThrow();
  });
});
it("refuses malformed explicit stock/media/receipt structures rather than resetting them", () => {
  const s = request(prepared());
  const changes = [
    (x: Shop) => {
      x.products[0].variants[0].id = undefined as unknown as string;
    },
    (x: Shop) => {
      x.orders[0].receipts.push({ kind: "payment", amount: -1 } as never);
    },
    (x: Shop) => {
      x.media.push(null as never);
    },
    (x: Shop) => {
      x.settings.terms = null as never;
    },
  ];
  for (const change of changes) {
    const saved = structuredClone(s);
    change(saved);
    expect(() => validateShop(saved)).toThrow(/shop/i);
  }
});
it("accepts a payment dated today in Dublin across the summer UTC date boundary", () => {
  let s = request(prepared());
  s = run(s, "shop_accept", { order: last(s).id });
  expect(() =>
    run(
      s,
      "shop_payment",
      {
        order: last(s).id,
        amount: 2500,
        date: "2027-04-02",
        method: "bank",
        reference: "dublin-date",
      },
      true,
      Date.parse("2027-04-01T23:30:00Z"),
    ),
  ).not.toThrow();
});
it("normalises receipt methods so casing cannot bypass duplicate transfer protection", () => {
  let s = request(prepared(2));
  const first = last(s).id;
  s = run(s, "shop_accept", { order: first });
  s = run(s, "shop_payment", {
    order: first,
    amount: 1000,
    date: "2027-01-04",
    reference: "Transfer-A",
    method: "bank",
  });
  s = request(s);
  const second = last(s).id;
  s = run(s, "shop_accept", { order: second });
  expect(() =>
    run(s, "shop_payment", {
      order: second,
      amount: 1000,
      date: "2027-01-04",
      reference: "transfer-a",
      method: "BANK",
    }),
  ).toThrow(/Duplicate/);
});
it("allows a corrected amount to reuse a fully reversed external reference while retaining all entries", () => {
  let s = request(prepared());
  const id = last(s).id;
  s = run(s, "shop_accept", { order: id });
  const payment = {
    order: id,
    date: "2027-01-04",
    reference: "Bank-amount-correction",
    method: "bank",
  };
  s = run(s, "shop_payment", { ...payment, amount: 1000 });
  s = run(s, "shop_reverse_receipt", {
    order: id,
    receipt: last(s).receipts[0].id,
    reason: "Amount was transcribed incorrectly",
  });
  s = run(s, "shop_payment", { ...payment, amount: 2500 });
  expect(orderBalance(last(s)).paid).toBe(2500);
  expect(last(s).receipts).toHaveLength(3);
  expect(() => run(s, "shop_payment", { ...payment, amount: 1 })).toThrow(
    /Duplicate/,
  );
});

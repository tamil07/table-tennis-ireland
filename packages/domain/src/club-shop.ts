// Canonical club-shop transitions. No I/O: callers supply verified identity, current permissions and server time.
export type ShopActor = {
  id: string;
  email: string;
  verified: boolean;
  emailVerified?: boolean;
  system?: boolean;
};
export type ShopMedia = {
  id: string;
  path: string;
  width: number;
  height: number;
  bytes: number;
  created: number;
};
export type ShopContext = {
  club: string;
  enabled: boolean;
  seller: boolean;
  junior: boolean;
  upload?: ShopMedia;
};
export type ShopSettings = {
  revision: number;
  sellerName: string;
  email: string;
  phone: string;
  address: string;
  collection: string;
  terms: string;
  returns: string;
  paymentInstructions: string;
  reservationHours: number;
};
export type ShopVariant = {
  id: string;
  label: string;
  size: string;
  colour: string;
  price: number;
  stock: number;
  active: boolean;
  prices: { at: number; price: number }[];
};
export type ShopProduct = {
  id: string;
  name: string;
  description: string;
  category: "apparel" | "equipment";
  material: string;
  allowName: boolean;
  allowNumber: boolean;
  printingPrice: number;
  imageIds: string[];
  published: boolean;
  variants: ShopVariant[];
};
export type ShopLine = {
  product: string;
  variant: string;
  productName: string;
  variantName: string;
  size: string;
  colour: string;
  material: string;
  quantity: number;
  unitPrice: number;
  printingPrice: number;
  printedName: string;
  printedNumber: string;
};
export type ShopReceipt = {
  id: string;
  kind: "payment" | "refund" | "reversal";
  reverses?: string;
  amount: number;
  date: string;
  method: string;
  reference: string;
  reason: string;
  actor: string;
  at: number;
};
export type ShopOrder = {
  id: string;
  number: string;
  buyer: string;
  buyerEmail: string;
  buyerName: string;
  created: number;
  updated: number;
  status:
    | "requested"
    | "accepted"
    | "ready"
    | "fulfilled"
    | "declined"
    | "cancelled"
    | "expired";
  lines: ShopLine[];
  total: number;
  seller: ShopSettings;
  receipts: ShopReceipt[];
  reserved: boolean;
  consumed: boolean;
  deadline: number;
  cancelRequested: boolean;
  reason: string;
  returned: {
    line: number;
    quantity: number;
    actor: string;
    at: number;
    reason: string;
  }[];
};
export type Shop = {
  settings: ShopSettings;
  products: ShopProduct[];
  orders: ShopOrder[];
  media: ShopMedia[];
  nextOrder: number;
};
export type ShopEvent = {
  buyer?: string;
  staff?: boolean;
  order: string;
  subject: string;
};
const MAX_MONEY = 10000000;
const check: (condition: unknown, message: string) => asserts condition = (
  condition,
  message,
) => {
  if (!condition) throw new Error(message);
};
function text(
  d: Record<string, unknown>,
  key: string,
  maximum = 200,
  required = false,
) {
  const v = typeof d[key] === "string" ? (d[key] as string).trim() : "";
  check(
    v.length <= maximum && (!required || v.length > 0),
    `Enter valid ${key}.`,
  );
  return v;
}
function integer(
  d: Record<string, unknown>,
  key: string,
  minimum: number,
  maximum: number,
) {
  const v = d[key];
  check(
    typeof v === "number" &&
      Number.isSafeInteger(v) &&
      v >= minimum &&
      v <= maximum,
    `Invalid ${key} amount or quantity.`,
  );
  return v;
}
export function newShop(): Shop {
  return {
    settings: {
      revision: 0,
      sellerName: "",
      email: "",
      phone: "",
      address: "",
      collection: "",
      terms: "",
      returns: "",
      paymentInstructions: "",
      reservationHours: 72,
    },
    products: [],
    orders: [],
    media: [],
    nextOrder: 0,
  };
}
export function shopConfigured(shop: Shop) {
  return [
    shop.settings.sellerName,
    shop.settings.email,
    shop.settings.phone,
    shop.settings.address,
    shop.settings.collection,
    shop.settings.terms,
    shop.settings.returns,
    shop.settings.paymentInstructions,
  ].every((v) => typeof v === "string" && v.trim().length > 0);
}
export function validateShop(value: unknown): asserts value is Shop {
  check(
    value && typeof value === "object" && !Array.isArray(value),
    "Saved shop data is invalid.",
  );
  const s = value as Shop;
  const strings = (o: unknown, keys: string[]) =>
    !!o &&
    typeof o === "object" &&
    keys.every((k) => typeof (o as Record<string, unknown>)[k] === "string");
  const nonnegative = (n: unknown) => Number.isSafeInteger(n) && Number(n) >= 0;
  const settings = (v: ShopSettings) =>
    strings(v, [
      "sellerName",
      "email",
      "phone",
      "address",
      "collection",
      "terms",
      "returns",
      "paymentInstructions",
    ]) &&
    nonnegative(v.revision) &&
    Number.isInteger(v.reservationHours) &&
    v.reservationHours >= 1 &&
    v.reservationHours <= 720;
  const unique = (rows: { id: string }[]) =>
    new Set(rows.map((r) => r.id)).size === rows.length;
  check(
    settings(s.settings) &&
      Array.isArray(s.products) &&
      Array.isArray(s.orders) &&
      Array.isArray(s.media) &&
      nonnegative(s.nextOrder),
    "Saved shop data is incomplete.",
  );
  for (const p of s.products)
    check(
      strings(p, ["id", "name", "description", "material"]) &&
        ["apparel", "equipment"].includes(p.category) &&
        typeof p.published === "boolean" &&
        typeof p.allowName === "boolean" &&
        typeof p.allowNumber === "boolean" &&
        nonnegative(p.printingPrice) &&
        Array.isArray(p.imageIds) &&
        p.imageIds.every((x) => typeof x === "string") &&
        Array.isArray(p.variants) &&
        p.variants.every(
          (v) =>
            strings(v, ["id", "label", "size", "colour"]) &&
            nonnegative(v.price) &&
            nonnegative(v.stock) &&
            typeof v.active === "boolean" &&
            Array.isArray(v.prices) &&
            v.prices.every(
              (h) => h && Number.isFinite(h.at) && nonnegative(h.price),
            ),
        ) &&
        unique(p.variants),
      "Saved shop stock or pricing is invalid.",
    );
  for (const m of s.media)
    check(
      strings(m, ["id", "path"]) &&
        Number.isInteger(m.bytes) &&
        m.bytes > 0 &&
        m.bytes <= 512000 &&
        Number.isInteger(m.width) &&
        m.width > 0 &&
        m.width <= 1600 &&
        Number.isInteger(m.height) &&
        m.height > 0 &&
        m.height <= 1600 &&
        Number.isFinite(m.created),
      "Saved shop media is invalid.",
    );
  for (const o of s.orders) {
    check(
      strings(o, [
        "id",
        "number",
        "buyer",
        "buyerEmail",
        "buyerName",
        "reason",
      ]) &&
        settings(o.seller) &&
        [
          "requested",
          "accepted",
          "ready",
          "fulfilled",
          "declined",
          "cancelled",
          "expired",
        ].includes(o.status) &&
        Number.isFinite(o.created) &&
        Number.isFinite(o.updated) &&
        Number.isFinite(o.deadline) &&
        [o.reserved, o.consumed, o.cancelRequested].every(
          (v) => typeof v === "boolean",
        ) &&
        Array.isArray(o.lines) &&
        o.lines.length > 0 &&
        o.lines.every(
          (l) =>
            strings(l, [
              "product",
              "variant",
              "productName",
              "variantName",
              "size",
              "colour",
              "material",
              "printedName",
              "printedNumber",
            ]) &&
            Number.isSafeInteger(l.quantity) &&
            l.quantity > 0 &&
            nonnegative(l.unitPrice) &&
            nonnegative(l.printingPrice),
        ) &&
        nonnegative(o.total) &&
        o.total ===
          o.lines.reduce(
            (n, l) => n + l.quantity * (l.unitPrice + l.printingPrice),
            0,
          ) &&
        Array.isArray(o.receipts) &&
        Array.isArray(o.returned),
      "Saved shop order is invalid.",
    );
    for (const r of o.receipts)
      check(
        strings(r, ["id", "date", "method", "reference", "reason", "actor"]) &&
          ["payment", "refund", "reversal"].includes(r.kind) &&
          Number.isSafeInteger(r.amount) &&
          r.amount > 0 &&
          Number.isFinite(r.at) &&
          (r.kind !== "reversal" ||
            (typeof r.reverses === "string" &&
              o.receipts.some(
                (x) => x.id === r.reverses && x.kind !== "reversal",
              ))),
        "Saved shop receipt is invalid.",
      );
    check(
      unique(o.receipts) &&
        o.returned.every(
          (r) =>
            strings(r, ["actor", "reason"]) &&
            Number.isInteger(r.line) &&
            r.line >= 0 &&
            r.line < o.lines.length &&
            Number.isInteger(r.quantity) &&
            r.quantity > 0 &&
            Number.isFinite(r.at),
        ),
      "Saved shop return history is invalid.",
    );
  }
  check(
    unique(s.products) && unique(s.orders) && unique(s.media),
    "Saved shop identifiers are invalid.",
  );
}
export function orderBalance(order: ShopOrder) {
  const reversed = new Set(
    order.receipts.filter((r) => r.kind === "reversal").map((r) => r.reverses),
  );
  const active = order.receipts.filter((r) => !reversed.has(r.id));
  const received = active
      .filter((r) => r.kind === "payment")
      .reduce((n, r) => n + r.amount, 0),
    refunded = active
      .filter((r) => r.kind === "refund")
      .reduce((n, r) => n + r.amount, 0);
  const paid = received - refunded;
  return {
    received,
    refunded,
    paid,
    due: ["accepted", "ready", "fulfilled"].includes(order.status)
      ? Math.max(0, order.total - paid)
      : 0,
    refundDue: order.status === "cancelled" ? paid : 0,
  };
}
const expired = (o: ShopOrder, now: number) =>
  o.reserved &&
  o.status === "accepted" &&
  o.deadline <= now &&
  o.total > 0 &&
  orderBalance(o).paid === 0;
export function stockAvailable(
  shop: Shop,
  product: string,
  variant: string,
  now: number,
) {
  const v = shop.products
    .find((p) => p.id === product)
    ?.variants.find((v) => v.id === variant);
  if (!v) return 0;
  const reserved = shop.orders
    .filter((o) => o.reserved && !expired(o, now))
    .flatMap((o) => o.lines)
    .filter((l) => l.product === product && l.variant === variant)
    .reduce((n, l) => n + l.quantity, 0);
  return v.stock - reserved;
}
export function publicShop(
  shop: Shop | undefined,
  enabled: boolean,
  now: number,
): ShopCatalogue | null {
  if (!enabled) return null;
  if (!shop) return { seller: null, products: [] };
  validateShop(shop);
  if (!shopConfigured(shop)) return { seller: null, products: [] };
  const {
    sellerName,
    email,
    phone,
    address,
    collection,
    terms,
    returns,
    revision,
  } = shop.settings;
  return {
    seller: {
      sellerName,
      email,
      phone,
      address,
      collection,
      terms,
      returns,
      revision,
    },
    products: shop.products
      .filter((p) => p.published)
      .map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        category: p.category,
        material: p.material,
        allowName: p.allowName,
        allowNumber: p.allowNumber,
        printingPrice: p.printingPrice,
        imageIds: [...p.imageIds],
        variants: p.variants
          .filter((v) => v.active)
          .map((v) => ({
            id: v.id,
            label: v.label,
            size: v.size,
            colour: v.colour,
            price: v.price,
            available: stockAvailable(shop, p.id, v.id, now),
          })),
      })),
  };
}
export function privateShop(
  original: Shop | undefined,
  actor: string,
  seller: boolean,
  enabled: boolean,
  now: number,
): Shop {
  const shop = structuredClone(original ?? newShop());
  for (const o of shop.orders)
    if (expired(o, now)) {
      o.reserved = false;
      o.status = "expired";
    }
  if (seller) return shop;
  shop.orders = shop.orders
    .filter((o) => o.buyer === actor)
    .map((o) => ({
      ...o,
      seller: {
        ...o.seller,
        paymentInstructions: o.deadline > 0 ? o.seller.paymentInstructions : "",
      },
    }));
  shop.products =
    enabled && shopConfigured(shop)
      ? shop.products
          .filter((p) => p.published)
          .map((p) => ({
            ...p,
            variants: p.variants
              .filter((v) => v.active)
              .map((v) => ({
                ...v,
                stock: stockAvailable(original!, p.id, v.id, now),
                prices: [],
              })),
          }))
      : [];
  shop.settings = { ...shop.settings, paymentInstructions: "" };
  if (!enabled) shop.settings = newShop().settings;
  shop.media = [];
  shop.nextOrder = 0;
  return shop;
}
function personal(value: string, number: boolean) {
  check(
    number
      ? /^\d{0,3}$/.test(value)
      : Array.from(value).length <= 40 &&
          !/[\u0000-\u001f\u007f<>]/.test(value),
    "Invalid printed name or number.",
  );
  return value;
}
export function shopTransition(
  original: Shop | undefined,
  actor: ShopActor,
  command: { id: string; type: string; data: Record<string, unknown> },
  now: number,
  ctx: ShopContext,
): { shop: Shop; events: ShopEvent[] } {
  if (original) validateShop(original);
  const shop = structuredClone(original ?? newShop()),
    events: ShopEvent[] = [];
  const d = command.data,
    id = command.id;
  for (const o of shop.orders)
    if (expired(o, now)) {
      o.status = "expired";
      o.reserved = false;
      o.updated = now;
      events.push({
        buyer: o.buyer,
        order: o.id,
        subject: `Order ${o.number}: unpaid reservation expired`,
      });
    }
  const staff = () => check(ctx.seller, "shop permission is required.");
  const product = (key = text(d, "product")) => {
    const p = shop.products.find((p) => p.id === key);
    check(p, "Product not found.");
    return p;
  };
  const order = () => {
    const o = shop.orders.find((o) => o.id === d.order);
    check(o && (ctx.seller || o.buyer === actor.id), "Order unavailable.");
    return o;
  };
  const update = (o: ShopOrder, subject: string) => {
    o.updated = now;
    events.push({
      buyer: o.buyer,
      order: o.id,
      subject: `Order ${o.number}: ${subject}`,
    });
  };
  switch (command.type) {
    case "shop_settings": {
      staff();
      const settings = {
        revision: shop.settings.revision + 1,
        sellerName: text(d, "sellerName", 200, true),
        email: text(d, "email", 254, true),
        phone: text(d, "phone", 80, true),
        address: text(d, "address", 500, true),
        collection: text(d, "collection", 2000, true),
        terms: text(d, "terms", 10000, true),
        returns: text(d, "returns", 5000, true),
        paymentInstructions: text(d, "paymentInstructions", 5000, true),
        reservationHours: integer(d, "reservationHours", 1, 720),
      };
      check(
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.email),
        "Enter a valid seller email.",
      );
      shop.settings = settings;
      break;
    }
    case "shop_product": {
      staff();
      const key = text(d, "product", 128) || id;
      let p = shop.products.find((p) => p.id === key);
      if (!p) {
        check(shop.products.length < 200, "Catalogue limit reached.");
        p = {
          id: key,
          name: "",
          description: "",
          category: "equipment",
          material: "",
          allowName: false,
          allowNumber: false,
          printingPrice: 0,
          imageIds: [],
          published: false,
          variants: [],
        };
        shop.products.push(p);
      }
      check(
        d.category === "apparel" || d.category === "equipment",
        "Select a product category.",
      );
      check(
        Array.isArray(d.imageIds) &&
          d.imageIds.length <= 4 &&
          d.imageIds.every(
            (x) => typeof x === "string" && shop.media.some((m) => m.id === x),
          ),
        "Choose uploaded club photos (maximum four).",
      );
      Object.assign(p, {
        name: text(d, "name", 120, true),
        description: text(d, "description", 3000, true),
        category: d.category,
        material: text(d, "material", 500, d.category === "apparel"),
        allowName: d.allowName === true,
        allowNumber: d.allowNumber === true,
        printingPrice: integer(d, "printingPrice", 0, MAX_MONEY),
        imageIds: [...new Set(d.imageIds as string[])],
      });
      break;
    }
    case "shop_variant": {
      staff();
      const p = product(),
        key = text(d, "variant", 128) || id;
      let v = p.variants.find((v) => v.id === key);
      const price = integer(d, "price", 0, MAX_MONEY),
        stock = integer(d, "stock", 0, 1000000);
      if (!v) {
        check(p.variants.length < 100, "Variant limit reached.");
        v = {
          id: key,
          label: "",
          size: "",
          colour: "",
          price,
          stock: 0,
          active: true,
          prices: [],
        };
        p.variants.push(v);
      }
      const reserved = v.stock - stockAvailable(shop, p.id, v.id, now);
      check(stock >= reserved, "Stock cannot be below accepted reservations.");
      const size = text(d, "size", 80, p.category === "apparel"),
        colour = text(d, "colour", 80, p.category === "apparel");
      if (!v.prices.length || v.price !== price)
        v.prices.push({ at: now, price });
      Object.assign(v, {
        label: text(d, "label", 160, true),
        size,
        colour,
        price,
        stock,
        active: d.active !== false,
      });
      break;
    }
    case "shop_publish": {
      staff();
      check(shopConfigured(shop), "Configure seller details and terms first.");
      const p = product();
      check(
        d.published === false || p.variants.some((v) => v.active),
        "Add an active variant first.",
      );
      p.published = d.published === true;
      break;
    }
    case "shop_image": {
      staff();
      const media = ctx.upload;
      check(
        media &&
          media.path === `${ctx.club}/${media.id}.jpg` &&
          media.bytes > 0 &&
          media.bytes <= 512000 &&
          media.width > 0 &&
          media.height > 0 &&
          media.width <= 1600 &&
          media.height <= 1600,
        "A verified image upload is required.",
      );
      check(
        shop.media.length < 400 && !shop.media.some((m) => m.id === media.id),
        "Image limit reached or image already registered.",
      );
      shop.media.push(media);
      break;
    }
    case "shop_request": {
      check(ctx.enabled, "The shop is currently unavailable.");
      check(shopConfigured(shop), "Seller details are not ready.");
      check(
        actor.verified &&
          (actor.emailVerified ?? actor.verified) &&
          /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(actor.email) &&
          !ctx.junior &&
          d.adult === true,
        "A verified adult account is required; juniors use a parent/guardian.",
      );
      check(
        d.consent === true && d.termsRevision === shop.settings.revision,
        "Review the current shop terms before requesting an order.",
      );
      check(
        shop.orders.filter(
          (o) =>
            o.buyer === actor.id &&
            ["requested", "accepted", "ready"].includes(o.status),
        ).length < 5,
        "Contact the club before placing more open orders.",
      );
      check(
        Array.isArray(d.lines) && d.lines.length > 0 && d.lines.length <= 10,
        "Choose one to ten order lines.",
      );
      const seen = new Set<string>();
      const lines: ShopLine[] = d.lines.map((raw: unknown) => {
        check(
          raw && typeof raw === "object" && !Array.isArray(raw),
          "Invalid order line.",
        );
        const l = raw as Record<string, unknown>,
          p = product(text(l, "product"));
        const v = p.variants.find((v) => v.id === l.variant && v.active);
        check(p.published && v, "This product or variant is unavailable.");

        check(
          l.expectedPrice === v.price &&
            l.expectedPrintingPrice === p.printingPrice,
          "Price changed: review the updated quote.",
        );
        const printedName = personal(text(l, "printedName", 80), false),
          printedNumber = personal(text(l, "printedNumber", 3), true);
        const key = `${p.id}:${v.id}:${printedName}:${printedNumber}`;
        check(
          !seen.has(key),
          "Combine identical variants/personalisation into one order line.",
        );
        seen.add(key);
        check(
          (!printedName || p.allowName) && (!printedNumber || p.allowNumber),
          "Personalisation is not offered for this product.",
        );
        check(
          (!printedName && !printedNumber) ||
            d.personalisationApproved === true,
          "Review and approve the exact printed name/number.",
        );
        return {
          product: p.id,
          variant: v.id,
          productName: p.name,
          variantName: v.label,
          size: v.size,
          colour: v.colour,
          material: p.material,
          quantity: integer(l, "quantity", 1, 20),
          unitPrice: v.price,
          printingPrice: printedName || printedNumber ? p.printingPrice : 0,
          printedName,
          printedNumber,
        };
      });
      const requested = new Map<string, number>();
      for (const l of lines) {
        const key = `${l.product}:${l.variant}`;
        requested.set(key, (requested.get(key) ?? 0) + l.quantity);
      }
      for (const l of lines)
        check(
          stockAvailable(shop, l.product, l.variant, now) >=
            requested.get(`${l.product}:${l.variant}`)!,
          "Insufficient current stock; refresh or contact the seller.",
        );
      const total = lines.reduce(
        (n, l) => n + l.quantity * (l.unitPrice + l.printingPrice),
        0,
      );
      check(total <= MAX_MONEY, "Order total limit exceeded.");
      check(
        !shop.orders.some((o) => o.id === id),
        "Order request identifier is already used.",
      );
      shop.nextOrder++;
      const o: ShopOrder = {
        id,
        number: `SHOP-${new Date(now).getUTCFullYear()}-${String(shop.nextOrder).padStart(5, "0")}`,
        buyer: actor.id,
        buyerEmail: actor.email.toLowerCase(),
        buyerName: text(d, "name", 160, true),
        created: now,
        updated: now,
        status: "requested",
        lines,
        total,
        seller: structuredClone(shop.settings),
        receipts: [],
        reserved: false,
        consumed: false,
        deadline: 0,
        cancelRequested: false,
        reason: "",
        returned: [],
      };
      shop.orders.push(o);
      events.push(
        {
          buyer: o.buyer,
          order: o.id,
          subject: `Order ${o.number}: request received, stock and payment not yet confirmed`,
        },
        {
          staff: true,
          order: o.id,
          subject: `Order ${o.number}: request awaiting review`,
        },
      );
      break;
    }
    case "shop_accept": {
      staff();
      check(ctx.enabled, "The shop is currently unavailable.");
      const o = order();
      check(
        ["requested", "expired"].includes(o.status),
        "Order is not awaiting acceptance.",
      );
      for (const l of o.lines)
        check(
          stockAvailable(shop, l.product, l.variant, now) >=
            o.lines
              .filter((x) => x.product === l.product && x.variant === l.variant)
              .reduce((n, x) => n + x.quantity, 0),
          "Insufficient stock for this variant.",
        );
      o.status = "accepted";
      o.reserved = true;
      o.deadline = now + shop.settings.reservationHours * 3600000;
      update(o, "accepted; arrange payment using the agreed instructions");
      break;
    }
    case "shop_decline": {
      staff();
      const o = order();
      check(o.status === "requested", "Only a new request can be declined.");
      o.status = "declined";
      o.reason = text(d, "reason", 500, true);
      update(o, "request declined");
      break;
    }
    case "shop_cancel": {
      const o = order();
      check(
        !["declined", "cancelled"].includes(o.status),
        "Order is already closed.",
      );
      o.reason = text(d, "reason", 500, true);
      if (orderBalance(o).paid > 0 || o.consumed) {
        o.cancelRequested = true;
        events.push({
          staff: true,
          order: o.id,
          subject: `Order ${o.number}: cancellation/return requested`,
        });
        update(o, "cancellation/return requested; staff review required");
      } else {
        o.status = "cancelled";
        o.reserved = false;
        update(o, "cancelled");
      }
      break;
    }
    case "shop_resolve_cancel": {
      staff();
      const o = order();
      check(o.cancelRequested, "No cancellation request is waiting.");
      o.reason = text(d, "reason", 500, true);
      check(typeof d.approve === "boolean", "Choose a cancellation decision.");
      o.cancelRequested = false;
      if (d.approve) {
        o.status = "cancelled";
        o.reserved = false;
      }
      update(
        o,
        d.approve
          ? "cancellation accepted; any refund must be recorded separately"
          : "cancellation reviewed; contact seller for details",
      );
      break;
    }
    case "shop_payment":
    case "shop_refund": {
      staff();
      const o = order(),
        refund = command.type === "shop_refund";
      check(
        !["requested", "declined"].includes(o.status),
        "Confirm the order before recording payment.",
      );
      const amount = integer(d, "amount", 1, MAX_MONEY),
        balance = orderBalance(o),
        reference = text(d, "reference", 200, true),
        method = text(d, "method", 80, true).toLowerCase(),
        date = text(d, "date", 10, true);
      check(
        ["bank", "cash", "other"].includes(method),
        "Choose bank, cash or other external payment.",
      );
      const today = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Europe/Dublin",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(now);
      check(
        /^\d{4}-\d{2}-\d{2}$/.test(date) &&
          Number.isFinite(Date.parse(date)) &&
          new Date(date).toISOString().slice(0, 10) === date &&
          date <= today,
        "Use a valid received/refunded date, not a future date in Ireland.",
      );
      check(
        !shop.orders.some((x) =>
          x.receipts.some(
            (r) =>
              r.kind === (refund ? "refund" : "payment") &&
              !x.receipts.some(
                (correction) =>
                  correction.kind === "reversal" &&
                  correction.reverses === r.id,
              ) &&
              r.method === method &&
              r.reference.toLowerCase() === reference.toLowerCase(),
          ),
        ),
        "Duplicate payment/refund reference already recorded.",
      );
      check(
        amount <= (refund ? balance.paid : Math.max(0, o.total - balance.paid)),
        "Amount exceeds the outstanding/received amount.",
      );
      check(
        !o.receipts.some((r) => r.id === id),
        "Receipt identifier already used.",
      );
      o.receipts.push({
        id,
        kind: refund ? "refund" : "payment",
        amount,
        date,
        method,
        reference,
        reason: text(d, "reason", 500, refund),
        actor: actor.id,
        at: now,
      });
      update(
        o,
        refund
          ? "external refund recorded; no money was moved by the portal"
          : "external payment recorded; no money was collected by the portal",
      );
      break;
    }
    case "shop_reverse_receipt": {
      staff();
      const o = order(),
        target = o.receipts.find((r) => r.id === d.receipt);
      check(
        target &&
          target.kind !== "reversal" &&
          !o.receipts.some((r) => r.reverses === target.id),
        "Receipt already corrected or unavailable.",
      );
      check(
        !o.receipts.some((r) => r.id === id),
        "Receipt identifier already used.",
      );
      o.receipts.push({
        id,
        kind: "reversal",
        reverses: target.id,
        amount: target.amount,
        date: new Date(now).toISOString().slice(0, 10),
        method: target.method,
        reference: `correction-${id}`,
        actor: actor.id,
        at: now,
        reason: text(d, "reason", 500, true),
      });
      const balance = orderBalance(o);
      check(
        balance.paid >= 0 && balance.paid <= o.total,
        "Correct dependent receipts/refunds first.",
      );
      update(o, "receipt correction recorded; no money was moved");
      break;
    }
    case "shop_ready": {
      staff();
      const o = order();
      check(
        o.status === "accepted" &&
          o.reserved &&
          !o.cancelRequested &&
          orderBalance(o).due === 0,
        "Confirmed payment and an accepted order are required.",
      );
      o.status = "ready";
      update(o, "ready for collection");
      break;
    }
    case "shop_fulfil": {
      staff();
      const o = order();
      check(
        o.status === "ready" &&
          o.reserved &&
          !o.cancelRequested &&
          orderBalance(o).due === 0,
        "Order is not ready for paid fulfilment.",
      );
      for (const l of o.lines) {
        const v = product(l.product).variants.find((v) => v.id === l.variant)!;
        check(v && v.stock >= l.quantity, "Physical stock is unavailable.");
        v.stock -= l.quantity;
      }
      o.reserved = false;
      o.consumed = true;
      o.status = "fulfilled";
      update(o, "collected/fulfilled");
      break;
    }
    case "shop_return_stock": {
      staff();
      const o = order();
      check(o.consumed, "Only supplied goods can be returned to stock.");
      const index = integer(d, "line", 0, o.lines.length - 1),
        quantity = integer(d, "quantity", 1, 20),
        l = o.lines[index];
      check(
        o.returned
          .filter((r) => r.line === index)
          .reduce((n, r) => n + r.quantity, 0) +
          quantity <=
          l.quantity,
        "Returned quantity exceeds supplied goods.",
      );
      const reason = text(d, "reason", 500, true),
        v = product(l.product).variants.find((v) => v.id === l.variant)!;
      check(v, "Variant unavailable for restocking.");
      v.stock += quantity;
      o.returned.push({
        line: index,
        quantity,
        actor: actor.id,
        at: now,
        reason,
      });
      update(o, "inspected goods returned to stock");
      break;
    }
    case "shop_expire":
      check(ctx.seller || actor.system, "shop permission is required.");
      break;
    default:
      throw new Error("Unknown shop operation.");
  }
  return { shop, events };
}

/** Audit only changed shop rows, not a complete copy of all buyers on each update. */
export function shopAudit(before: Shop | undefined, after: Shop) {
  const old = before ?? newShop(),
    changes: Record<string, unknown> = {};
  for (const key of ["products", "orders", "media"] as const) {
    const a = old[key],
      b = after[key];
    const ids = new Set([...a, ...b].map((r) => r.id));
    const changed = [...ids].filter(
      (id) =>
        JSON.stringify(a.find((r) => r.id === id)) !==
        JSON.stringify(b.find((r) => r.id === id)),
    );
    if (changed.length)
      changes[key] = {
        before: a.filter((r) => changed.includes(r.id)),
        after: b.filter((r) => changed.includes(r.id)),
      };
  }
  if (JSON.stringify(old.settings) !== JSON.stringify(after.settings))
    changes.settings = { before: old.settings, after: after.settings };
  return changes;
}

export type ShopCatalogue = {
  seller: Pick<
    ShopSettings,
    | "sellerName"
    | "email"
    | "phone"
    | "address"
    | "collection"
    | "terms"
    | "returns"
    | "revision"
  > | null;
  products: (Pick<
    ShopProduct,
    | "id"
    | "name"
    | "description"
    | "category"
    | "material"
    | "allowName"
    | "allowNumber"
    | "printingPrice"
    | "imageIds"
  > & {
    variants: (Pick<
      ShopVariant,
      "id" | "label" | "size" | "colour" | "price"
    > & { available: number })[];
  })[];
};

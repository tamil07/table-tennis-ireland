import { useEffect, useRef, useState } from "react";
import {
  newShop,
  orderBalance,
  stockAvailable,
  type ClubState,
  type Shop,
  type ShopCatalogue,
  type ShopLine,
  type ShopOrder,
} from "@tti/domain";
import { formatPublicPrice } from "./public-club-data";
import { shopPhoto } from "./club-client";

type Action = (
  type: string,
  data: Record<string, unknown>,
  version?: number,
) => Promise<boolean>;
type Field = {
  key: string;
  label: string;
  type?: "text" | "textarea" | "number" | "checkbox" | "date";
  value?: string | number | boolean | string[];
  required?: boolean;
  options?: [string, string][];
  multiple?: boolean;
  step?: string;
};
function ShopForm({
  title,
  fields,
  submit,
  version,
  busy,
}: {
  title: string;
  fields: Field[];
  submit: (data: Record<string, unknown>, version: number) => Promise<boolean>;
  version: number;
  busy: boolean;
}) {
  const initial = () =>
    Object.fromEntries(
      fields.map((f) => [
        f.key,
        f.value ?? (f.multiple ? [] : f.type === "checkbox" ? false : ""),
      ]),
    );
  const [values, setValues] = useState(initial),
    [base, setBase] = useState(version),
    [dirty, setDirty] = useState(false),
    [error, setError] = useState("");
  const reset = () => {
    setValues(initial());
    setBase(version);
    setDirty(false);
    setError("");
  };
  useEffect(() => {
    if (!dirty) reset();
  }, [version, dirty]);
  const stale = dirty && base !== version;
  return (
    <form
      className="shop-form"
      aria-label={title}
      onSubmit={(e) => {
        e.preventDefault();
        if (stale) return;
        const data = Object.fromEntries(
          fields.map((f) => [
            f.key,
            f.type === "number" ? Number(values[f.key]) : values[f.key],
          ]),
        );
        void submit(data, base)
          .then((ok) => {
            if (ok) {
              setDirty(false);
              setValues(initial());
              setError("");
            }
          })
          .catch((e) =>
            setError(e instanceof Error ? e.message : "Unable to save."),
          );
      }}
    >
      <h3>{title}</h3>
      {fields.map((f) => (
        <label key={f.key}>
          {f.label}
          {f.options ? (
            <select
              aria-label={f.label}
              multiple={f.multiple}
              value={values[f.key] as string | string[]}
              disabled={busy}
              required={f.required}
              onChange={(e) => {
                setDirty(true);
                setValues({
                  ...values,
                  [f.key]: f.multiple
                    ? Array.from(e.target.selectedOptions).map((o) => o.value)
                    : e.target.value,
                });
              }}
            >
              {f.options.map(([value, name]) => (
                <option key={value} value={value}>
                  {name}
                </option>
              ))}
            </select>
          ) : f.type === "textarea" ? (
            <textarea
              aria-label={f.label}
              value={String(values[f.key])}
              maxLength={10000}
              required={f.required}
              disabled={busy}
              onChange={(e) => {
                setDirty(true);
                setValues({ ...values, [f.key]: e.target.value });
              }}
            />
          ) : (
            <input
              aria-label={f.label}
              type={f.type ?? "text"}
              step={f.step}
              checked={
                f.type === "checkbox" ? Boolean(values[f.key]) : undefined
              }
              value={f.type === "checkbox" ? undefined : String(values[f.key])}
              maxLength={5000}
              required={f.required}
              disabled={busy}
              onChange={(e) => {
                setDirty(true);
                setValues({
                  ...values,
                  [f.key]:
                    f.type === "checkbox" ? e.target.checked : e.target.value,
                });
              }}
            />
          )}
        </label>
      ))}
      {stale && (
        <p role="alert">
          Club data changed while you were editing. Review the current record
          and reload this form before saving.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      <div>
        <button disabled={busy || stale}>Save</button>{" "}
        <button type="button" disabled={busy} onClick={reset}>
          Reload form
        </button>
      </div>
    </form>
  );
}
export function ShopPhoto({
  club,
  image,
  staff = false,
  name,
}: {
  club: string;
  image: string;
  staff?: boolean;
  name: string;
}) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    let active = true,
      cleanup: (() => void) | undefined;
    setUrl("");
    void shopPhoto(club, image, staff)
      .then((photo) => {
        if (!active) {
          if (photo.revoke) URL.revokeObjectURL(photo.url);
          return;
        }
        setUrl(photo.url);
        if (photo.revoke) cleanup = () => URL.revokeObjectURL(photo.url);
      })
      .catch(() => {});
    return () => {
      active = false;
      cleanup?.();
    };
  }, [club, image, staff]);
  return url ? (
    <img className="shop-photo" src={url} alt={name} loading="lazy" />
  ) : (
    <span className="shop-photo-placeholder">Photo preview unavailable</span>
  );
}
type CartLine = {
  product: string;
  variant: string;
  quantity: number;
  expectedPrice: number;
  expectedPrintingPrice: number;
  printedName: string;
  printedNumber: string;
  label: string;
};
function ProductCard({
  club,
  product,
  staff,
  signin,
  add,
}: {
  club: string;
  product: ShopCatalogue["products"][number];
  staff: boolean;
  signin?: string;
  add?: (line: CartLine) => void;
}) {
  const [variantId, setVariantId] = useState(product.variants[0]?.id ?? ""),
    [quantity, setQuantity] = useState(1),
    [printedName, setPrintedName] = useState(""),
    [printedNumber, setPrintedNumber] = useState("");
  const variant =
    product.variants.find((v) => v.id === variantId) ?? product.variants[0];
  return (
    <article className="shop-card">
      <h3>{product.name}</h3>
      {product.imageIds.map((image) => (
        <ShopPhoto
          key={image}
          club={club}
          image={image}
          staff={staff}
          name={product.name}
        />
      ))}
      <p>{product.description}</p>
      {product.material && <p>Material: {product.material}</p>}
      <label>
        Size / colour / option
        <select
          aria-label={`Option for ${product.name}`}
          value={variant?.id ?? ""}
          onChange={(e) => setVariantId(e.target.value)}
        >
          {product.variants.map((v) => (
            <option key={v.id} value={v.id}>
              {v.label} · {formatPublicPrice(v.price)} · {v.available} available
            </option>
          ))}
        </select>
      </label>
      {variant && (
        <p>
          <strong>{formatPublicPrice(variant.price)}</strong>
          {product.printingPrice > 0 &&
          (product.allowName || product.allowNumber)
            ? ` + ${formatPublicPrice(product.printingPrice)} per item when personalised`
            : ""}
        </p>
      )}
      {add ? (
        <>
          <label>
            Quantity
            <input
              aria-label={`Quantity for ${product.name}`}
              type="number"
              min="1"
              max="20"
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
            />
          </label>
          {product.allowName && (
            <label>
              Optional printed name
              <input
                aria-label={`Printed name for ${product.name}`}
                maxLength={40}
                value={printedName}
                onChange={(e) => setPrintedName(e.target.value)}
              />
            </label>
          )}
          {product.allowNumber && (
            <label>
              Optional printed number
              <input
                aria-label={`Printed number for ${product.name}`}
                inputMode="numeric"
                maxLength={3}
                value={printedNumber}
                onChange={(e) => setPrintedNumber(e.target.value)}
              />
            </label>
          )}
          <button
            disabled={
              !variant ||
              !Number.isInteger(quantity) ||
              quantity < 1 ||
              quantity > Math.min(20, variant.available)
            }
            onClick={() =>
              variant &&
              add({
                product: product.id,
                variant: variant.id,
                quantity,
                expectedPrice: variant.price,
                expectedPrintingPrice: product.printingPrice,
                printedName,
                printedNumber,
                label: `${product.name} / ${variant.label}`,
              })
            }
          >
            Add {product.name} to order
          </button>
        </>
      ) : signin ? (
        <a href={signin}>Sign in or create an account to request this item</a>
      ) : null}
      {(product.allowName || product.allowNumber) && (
        <small>
          Printing is optional. Review exact spelling and numbers before
          submitting; the selected printing applies to every item in that line.
        </small>
      )}
    </article>
  );
}
export function ShopCatalogueView({
  club,
  catalogue,
  signin,
  staff = false,
  add,
}: {
  club: string;
  catalogue: ShopCatalogue;
  signin?: string;
  staff?: boolean;
  add?: (line: CartLine) => void;
}) {
  return (
    <section className="shop" aria-label="Club shop catalogue">
      {catalogue.seller && (
        <>
          <p>
            Sold by {catalogue.seller.sellerName}. {catalogue.seller.collection}
          </p>
          <p>
            Order requests require staff confirmation. No payment is taken
            online.
          </p>
        </>
      )}
      {!catalogue.products.length && (
        <p>No products are currently published.</p>
      )}
      <div className="shop-grid">
        {catalogue.products.map((p) => (
          <ProductCard
            key={p.id}
            club={club}
            product={p}
            staff={staff}
            signin={signin}
            add={add}
          />
        ))}
      </div>
    </section>
  );
}
const euro = (value: unknown) => Math.round(Number(value) * 100);
const dateToday = () =>
  new Date().toLocaleDateString("en-CA", {
    timeZone: "Europe/Dublin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
function downloadOrder(order: ShopOrder) {
  const url = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify(
          {
            ...order,
            notice:
              "Order record and manually recorded financial history. The portal does not transfer money; this is not a VAT invoice.",
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    ),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `${order.number}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function ClubShop({
  state,
  actor,
  seller,
  enabled,
  busy,
  act,
  upload,
}: {
  state: ClubState;
  actor: string;
  seller: boolean;
  enabled: boolean;
  busy: boolean;
  act: Action;
  upload: (file: File, id: string) => Promise<boolean>;
}) {
  const shop = state.shop ?? newShop(),
    [productId, setProductId] = useState(""),
    [variantId, setVariantId] = useState(""),
    [cart, setCart] = useState<CartLine[]>([]),
    [cartError, setCartError] = useState(""),
    [file, setFile] = useState<File | null>(null);
  const uploadId = useRef<string | null>(null);
  const product = shop.products.find((p) => p.id === productId),
    variant = product?.variants.find((v) => v.id === variantId);
  const quoteRevision = useRef(shop.settings.revision);
  const catalogue: ShopCatalogue = {
    seller: shop.settings.sellerName ? shop.settings : null,
    products: enabled
      ? shop.products
          .filter((p) => p.published)
          .map((p) => ({
            ...p,
            variants: p.variants
              .filter((v) => v.active)
              .map((v) => ({
                ...v,
                available: seller
                  ? stockAvailable(shop, p.id, v.id, Date.now())
                  : v.stock,
              })),
          }))
      : [],
  };
  const add = (line: CartLine) => {
    if (!cart.length) quoteRevision.current = shop.settings.revision;
    const same = cart.find(
      (l) =>
        l.product === line.product &&
        l.variant === line.variant &&
        l.printedName === line.printedName &&
        l.printedNumber === line.printedNumber,
    );
    if (
      same &&
      (same.expectedPrice !== line.expectedPrice ||
        same.expectedPrintingPrice !== line.expectedPrintingPrice)
    ) {
      setCartError(
        "Prices changed. Refresh the existing order lines before adding more.",
      );
      return;
    }
    if (
      (same && same.quantity + line.quantity > 20) ||
      (!same && cart.length >= 10)
    ) {
      setCartError("Use at most ten lines and twenty items per line.");
      return;
    }
    setCart(
      same
        ? cart.map((l) =>
            l === same ? { ...l, quantity: l.quantity + line.quantity } : l,
          )
        : [...cart, line],
    );
    setCartError("");
  };
  const total = cart.reduce(
    (n, l) =>
      n +
      l.quantity *
        (l.expectedPrice +
          (l.printedName || l.printedNumber ? l.expectedPrintingPrice : 0)),
    0,
  );
  const form = (
    title: string,
    type: string,
    fields: Field[],
    transform: (d: Record<string, unknown>) => Record<string, unknown> = (d) =>
      d,
    key = title,
  ) => (
    <ShopForm
      key={key}
      title={title}
      fields={fields}
      version={state.version}
      busy={busy}
      submit={(d, version) => act(type, transform(d), version)}
    />
  );
  return (
    <section className="shop" aria-label="Shop and order history">
      <h2>{seller ? "Shop management" : "Club shop and your orders"}</h2>
      {!enabled && seller && (
        <p>
          Shop is disabled. Access managers can enable Club shop in Management.
          Drafts and previous orders remain available to authorised staff.
        </p>
      )}
      {enabled && (
        <>
          <ShopCatalogueView
            club={state.club}
            catalogue={catalogue}
            staff={seller}
            add={add}
          />
          {cart.length > 0 && (
            <article className="shop-card">
              <h3>Review order request</h3>
              <ul>
                {cart.map((l, i) => (
                  <li key={i}>
                    {l.quantity} × {l.label} ·{" "}
                    {l.printedName && `Name: ${l.printedName} `}
                    {l.printedNumber && `Number: ${l.printedNumber} `}·{" "}
                    {formatPublicPrice(
                      l.quantity *
                        (l.expectedPrice +
                          (l.printedName || l.printedNumber
                            ? l.expectedPrintingPrice
                            : 0)),
                    )}{" "}
                    <button
                      onClick={() => setCart(cart.filter((_, n) => n !== i))}
                    >
                      Remove line {i + 1}
                    </button>
                  </li>
                ))}
              </ul>
              <p>
                Total: <strong>{formatPublicPrice(total)}</strong>
              </p>
              <p>
                Stock/payment are not confirmed until staff accept. Ordering
                does not make you a club member.
              </p>
              <details>
                <summary>Seller terms and returns</summary>
                <p>{shop.settings.terms}</p>
                <p>{shop.settings.returns}</p>
                <p>
                  {shop.settings.sellerName} · {shop.settings.email} ·{" "}
                  {shop.settings.phone} · {shop.settings.address}
                </p>
              </details>
              <button
                onClick={() => {
                  const updated: CartLine[] = [];
                  for (const l of cart) {
                    const p = catalogue.products.find(
                        (p) => p.id === l.product,
                      ),
                      v = p?.variants.find((v) => v.id === l.variant);
                    if (!p || !v) {
                      setCartError(
                        "An item is unavailable. Remove it before continuing.",
                      );
                      return;
                    }
                    updated.push({
                      ...l,
                      expectedPrice: v.price,
                      expectedPrintingPrice: p.printingPrice,
                    });
                  }
                  quoteRevision.current = shop.settings.revision;
                  setCart(updated);
                  setCartError(
                    "Prices refreshed. Review the exact total and printing before submitting.",
                  );
                }}
              >
                Refresh prices for review
              </button>
              {cartError && <p role="status">{cartError}</p>}
              <ShopForm
                title="Submit order request"
                fields={[
                  {
                    key: "name",
                    label: "Adult buyer name",
                    required: true,
                    value: state.people.find((p) => p.id === actor)?.name ?? "",
                  },
                  {
                    key: "adult",
                    label: "I am an adult buying for myself or my child",
                    type: "checkbox",
                    required: true,
                  },
                  {
                    key: "consent",
                    label:
                      "I accept the seller terms and cancellation information",
                    type: "checkbox",
                    required: true,
                  },
                  {
                    key: "personalisationApproved",
                    label:
                      "I reviewed quantities, size, colour, total and exact optional printed text",
                    type: "checkbox",
                    required: true,
                  },
                ]}
                version={state.version}
                busy={busy}
                submit={async (d, version) => {
                  const ok = await act(
                    "shop_request",
                    { ...d, termsRevision: quoteRevision.current, lines: cart },
                    version,
                  );
                  if (ok) setCart([]);
                  return ok;
                }}
              />
            </article>
          )}
        </>
      )}
      {seller && (
        <>
          {form("Shop seller settings", "shop_settings", [
            {
              key: "sellerName",
              label: "Seller name",
              value: shop.settings.sellerName,
              required: true,
            },
            {
              key: "email",
              label: "Seller email",
              value: shop.settings.email,
              required: true,
            },
            {
              key: "phone",
              label: "Seller phone",
              value: shop.settings.phone,
              required: true,
            },
            {
              key: "address",
              label: "Seller postal address",
              value: shop.settings.address,
              required: true,
            },
            {
              key: "collection",
              label: "Collection instructions",
              type: "textarea",
              value: shop.settings.collection,
              required: true,
            },
            {
              key: "terms",
              label: "Order acceptance terms",
              type: "textarea",
              value: shop.settings.terms,
              required: true,
            },
            {
              key: "returns",
              label: "Cancellation and returns information",
              type: "textarea",
              value: shop.settings.returns,
              required: true,
            },
            {
              key: "paymentInstructions",
              label: "Payment arrangements shared after acceptance",
              type: "textarea",
              value: shop.settings.paymentInstructions,
              required: true,
            },
            {
              key: "reservationHours",
              label: "Unpaid stock reservation hours",
              type: "number",
              value: shop.settings.reservationHours,
              required: true,
            },
          ])}
          <article className="shop-card">
            <h3>Product photos</h3>
            <p>
              Upload product-only photos. JPEG, PNG and WebP input is resized to
              a bounded JPEG; location metadata is removed. Do not upload
              personal records or customer names.
            </p>
            <label>
              Product photo
              <input
                aria-label="Product photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  setFile(e.target.files?.[0] ?? null);
                  uploadId.current = null;
                }}
              />
            </label>
            <button
              disabled={busy || !file}
              onClick={() => {
                if (!file) return;
                uploadId.current ??= crypto.randomUUID();
                void upload(file, uploadId.current).then((ok) => {
                  if (ok) {
                    setFile(null);
                    uploadId.current = null;
                  }
                });
              }}
            >
              Upload product photo
            </button>
            <p>
              Latest twelve uploaded photos; all registered photos remain
              selectable below.
            </p>
            <div className="shop-photos">
              {shop.media.slice(-12).map((m) => (
                <div key={m.id}>
                  <ShopPhoto
                    club={state.club}
                    image={m.id}
                    staff
                    name="Uploaded product"
                  />
                  <small>{m.id}</small>
                </div>
              ))}
            </div>
          </article>
          <label>
            Manage product
            <select
              aria-label="Manage product"
              value={productId}
              onChange={(e) => {
                setProductId(e.target.value);
                setVariantId("");
              }}
            >
              <option value="">Create a new product</option>
              {shop.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.published ? " · published" : " · draft"}
                </option>
              ))}
            </select>
          </label>
          {form(
            product ? "Edit product" : "Create product",
            "shop_product",
            [
              {
                key: "name",
                label: "Product name",
                value: product?.name,
                required: true,
              },
              {
                key: "description",
                label: "Product description",
                type: "textarea",
                value: product?.description,
                required: true,
              },
              {
                key: "category",
                label: "Product category",
                options: [
                  ["apparel", "Apparel"],
                  ["equipment", "Table-tennis equipment"],
                ],
                value: product?.category ?? "apparel",
              },
              {
                key: "material",
                label: "Material / composition",
                value: product?.material,
                required: false,
              },
              {
                key: "allowName",
                label: "Offer optional printed name",
                type: "checkbox",
                value: product?.allowName,
              },
              {
                key: "allowNumber",
                label: "Offer optional printed number",
                type: "checkbox",
                value: product?.allowNumber,
              },
              {
                key: "printingPriceEuro",
                label: "Printing charge per item (€), zero if free",
                type: "number",
                step: "0.01",
                value: (product?.printingPrice ?? 0) / 100,
                required: true,
              },
              {
                key: "imageIds",
                label: "Attached photos (maximum four)",
                options: shop.media.map((m, i) => [
                  m.id,
                  `Photo ${i + 1} · ${m.width}×${m.height}`,
                ]),
                multiple: true,
                value: product?.imageIds ?? [],
              },
            ],
            (d) => ({
              ...d,
              product: product?.id ?? "",
              printingPrice: euro(d.printingPriceEuro),
            }),
            `product-${productId}`,
          )}
          {product && (
            <article className="shop-card">
              <h3>Variants and prices for {product.name}</h3>
              <label>
                Manage variant
                <select
                  aria-label="Manage variant"
                  value={variantId}
                  onChange={(e) => setVariantId(e.target.value)}
                >
                  <option value="">Create a new variant</option>
                  {product.variants.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </label>
              {form(
                variant ? "Edit variant price and stock" : "Add variant",
                "shop_variant",
                [
                  {
                    key: "label",
                    label: "Variant label",
                    value: variant?.label,
                    required: true,
                  },
                  {
                    key: "size",
                    label: "Size",
                    value: variant?.size,
                    required: product.category === "apparel",
                  },
                  {
                    key: "colour",
                    label: "Colour",
                    value: variant?.colour,
                    required: product.category === "apparel",
                  },
                  {
                    key: "priceEuro",
                    label: "Current selling price (€)",
                    type: "number",
                    step: "0.01",
                    value: (variant?.price ?? 0) / 100,
                    required: true,
                  },
                  {
                    key: "stock",
                    label: "Physical stock on hand (includes reserved items)",
                    type: "number",
                    value: variant?.stock ?? 0,
                    required: true,
                  },
                  {
                    key: "active",
                    label: "Variant available for new orders",
                    type: "checkbox",
                    value: variant?.active ?? true,
                  },
                ],
                (d) => ({
                  ...d,
                  product: product.id,
                  variant: variant?.id ?? "",
                  price: euro(d.priceEuro),
                }),
                `variant-${product.id}-${variantId}`,
              )}
              <button
                disabled={busy}
                onClick={() =>
                  void act(
                    "shop_publish",
                    { product: product.id, published: !product.published },
                    state.version,
                  )
                }
              >
                {product.published ? "Unpublish product" : "Publish product"}
              </button>
              <p>
                Price changes apply to the current catalogue. Existing orders
                keep their agreed prices. No automatic sale/was-price claims are
                made.
              </p>
            </article>
          )}
        </>
      )}
      <h3>
        {seller ? "Club order requests and history" : "Your order history"}
      </h3>
      {!shop.orders.length && <p>No orders recorded.</p>}
      {[...shop.orders].reverse().map((order) => (
        <OrderCard
          key={order.id}
          order={order}
          seller={seller}
          busy={busy}
          version={state.version}
          act={act}
        />
      ))}
    </section>
  );
}
function OrderCard({
  order: o,
  seller,
  busy,
  version,
  act,
}: {
  order: ShopOrder;
  seller: boolean;
  busy: boolean;
  version: number;
  act: Action;
}) {
  const balance = orderBalance(o);
  const form = (
    title: string,
    type: string,
    fields: Field[],
    transform: (d: Record<string, unknown>) => Record<string, unknown> = (d) =>
      d,
  ) => (
    <ShopForm
      title={title}
      fields={fields}
      version={version}
      busy={busy}
      submit={(d, atVersion) =>
        act(type, { ...transform(d), order: o.id }, atVersion)
      }
    />
  );
  const reason = {
    key: "reason",
    label: "Reason (visible to the buyer)",
    required: true,
  } satisfies Field;
  return (
    <article className="shop-order" aria-label={`Order ${o.number}`}>
      <h4>{o.number}</h4>
      <p>
        Status: <strong>{o.status}</strong>
        {o.cancelRequested ? " · cancellation/return requested" : ""}
      </p>
      {seller && (
        <p>
          Buyer: {o.buyerName} · {o.buyerEmail}
        </p>
      )}
      <ul>
        {o.lines.map((l: ShopLine, i) => (
          <li key={i}>
            {l.quantity} × {l.productName} / {l.variantName}{" "}
            {l.material && `· ${l.material}`}{" "}
            {l.printedName && `· Name: ${l.printedName}`}{" "}
            {l.printedNumber && `· Number: ${l.printedNumber}`} ·{" "}
            {formatPublicPrice(l.unitPrice + l.printingPrice)} each
          </li>
        ))}
      </ul>
      <p>
        Total {formatPublicPrice(o.total)} · Recorded net payment{" "}
        {formatPublicPrice(balance.paid)} · Outstanding{" "}
        {formatPublicPrice(balance.due)}
        {balance.refundDue > 0
          ? ` · Refund follow-up ${formatPublicPrice(balance.refundDue)}`
          : ""}
      </p>
      {o.deadline > 0 && (
        <p>
          Payment reservation deadline:{" "}
          {new Date(o.deadline).toLocaleString("en-IE", {
            timeZone: "Europe/Dublin",
          })}
        </p>
      )}
      <details>
        <summary>Order record, terms and seller contact</summary>
        <p>
          {o.seller.sellerName} · {o.seller.email} · {o.seller.phone} ·{" "}
          {o.seller.address}
        </p>
        <p>{o.seller.collection}</p>
        <p>{o.seller.terms}</p>
        <p>{o.seller.returns}</p>
        {o.seller.paymentInstructions && <p>{o.seller.paymentInstructions}</p>}
        <ul>
          {o.receipts.map((r) => (
            <li key={r.id}>
              {r.kind}: {formatPublicPrice(r.amount)} · {r.date} · {r.method} ·{" "}
              {r.reference}
              {r.reason ? ` · ${r.reason}` : ""}
            </li>
          ))}
        </ul>
        <button onClick={() => downloadOrder(o)}>Download order record</button>
      </details>
      {o.reason && <p>{o.reason}</p>}
      {!["cancelled", "declined"].includes(o.status) &&
        !o.cancelRequested &&
        form("Request cancellation / return", "shop_cancel", [reason])}
      {seller && (
        <>
          {["requested", "expired"].includes(o.status) && (
            <button
              disabled={busy}
              onClick={() => void act("shop_accept", { order: o.id }, version)}
            >
              Accept and reserve stock
            </button>
          )}
          {o.status === "requested" &&
            form("Decline order request", "shop_decline", [reason])}
          {o.cancelRequested &&
            form("Resolve cancellation / return", "shop_resolve_cancel", [
              reason,
              {
                key: "approve",
                label: "Approve cancellation",
                type: "checkbox",
              },
            ])}
          {!["requested", "declined"].includes(o.status) && (
            <>
              {form(
                "Record external payment",
                "shop_payment",
                [
                  {
                    key: "amountEuro",
                    label: "Amount received (€)",
                    type: "number",
                    step: "0.01",
                    required: true,
                  },
                  {
                    key: "date",
                    label: "Date received",
                    type: "date",
                    value: dateToday(),
                    required: true,
                  },
                  {
                    key: "method",
                    label: "Payment method",
                    options: [
                      ["bank", "Bank transfer"],
                      ["cash", "Cash"],
                      ["other", "Other external payment"],
                    ],
                    value: "bank",
                  },
                  {
                    key: "reference",
                    label: "Unique payment reference",
                    required: true,
                  },
                ],
                (d) => ({ ...d, amount: euro(d.amountEuro) }),
              )}
              {balance.paid > 0 &&
                form(
                  "Record external refund",
                  "shop_refund",
                  [
                    {
                      key: "amountEuro",
                      label: "Amount refunded (€)",
                      type: "number",
                      step: "0.01",
                      required: true,
                    },
                    {
                      key: "date",
                      label: "Date refunded",
                      type: "date",
                      value: dateToday(),
                      required: true,
                    },
                    {
                      key: "method",
                      label: "Refund method",
                      options: [
                        ["bank", "Bank transfer"],
                        ["cash", "Cash"],
                        ["other", "Other external refund"],
                      ],
                      value: "bank",
                    },
                    {
                      key: "reference",
                      label: "Unique refund reference",
                      required: true,
                    },
                    reason,
                  ],
                  (d) => ({ ...d, amount: euro(d.amountEuro) }),
                )}
              {o.receipts.some(
                (r) =>
                  r.kind !== "reversal" &&
                  !o.receipts.some((other) => other.reverses === r.id),
              ) &&
                form("Correct a receipt entry", "shop_reverse_receipt", [
                  {
                    key: "receipt",
                    label: "Receipt being corrected",
                    options: o.receipts
                      .filter(
                        (r) =>
                          r.kind !== "reversal" &&
                          !o.receipts.some((other) => other.reverses === r.id),
                      )
                      .map((r) => [
                        r.id,
                        `${r.kind} ${formatPublicPrice(r.amount)} · ${r.reference}`,
                      ]),
                    value:
                      o.receipts.find(
                        (r) =>
                          r.kind !== "reversal" &&
                          !o.receipts.some((other) => other.reverses === r.id),
                      )?.id ?? "",
                    required: true,
                  },
                  reason,
                ])}
            </>
          )}
          {o.status === "accepted" &&
            balance.due === 0 &&
            !o.cancelRequested && (
              <button
                disabled={busy}
                onClick={() => void act("shop_ready", { order: o.id }, version)}
              >
                Mark ready for collection
              </button>
            )}
          {o.status === "ready" && balance.due === 0 && !o.cancelRequested && (
            <button
              disabled={busy}
              onClick={() => void act("shop_fulfil", { order: o.id }, version)}
            >
              Record collection / fulfilment
            </button>
          )}
          {o.consumed &&
            form(
              "Return inspected goods to stock",
              "shop_return_stock",
              [
                {
                  key: "line",
                  label: "Returned order line",
                  options: o.lines.map((l, i) => [
                    String(i),
                    `${l.productName} / ${l.variantName}`,
                  ]),
                  value: "0",
                },
                {
                  key: "quantity",
                  label: "Quantity actually returned",
                  type: "number",
                  required: true,
                },
                reason,
              ],
              (d) => ({ ...d, line: Number(d.line) }),
            )}
        </>
      )}
    </article>
  );
}

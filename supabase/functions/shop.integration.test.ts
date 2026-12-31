// Actual handlers, loopback Auth/PostgREST/Storage and intercepted mail. Never hosted services.
import { demoClub } from "../../packages/domain/src/operations-demo.ts";
function assert(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}
const outside = "81000000-0000-4000-8000-000000000001",
  outside2 = "81000000-0000-4000-8000-000000000002";
const jpeg = () =>
  new Uint8Array([
    255, 216, 255, 225, 0, 8, 69, 120, 105, 102, 0, 0, 255, 192, 0, 17, 8, 0,
    10, 0, 20, 3, 1, 17, 0, 2, 17, 0, 3, 17, 0, 255, 218, 0, 12, 3, 1, 0, 2, 17,
    3, 17, 0, 63, 0, 0, 255, 217,
  ]);
Deno.test(
  "shop HTTP: outside buyers, price snapshots, stock CAS, private photos, email checks and disablement",
  async () => {
    let state = demoClub(),
      conflict = false,
      lostCommitResponse = false,
      mailIdentityMatches = true;
    state.notices = [];
    state.audit = [];
    const objects = new Map<string, Uint8Array>();
    let uploads = 0,
      delivered = 0;
    const originalFetch = globalThis.fetch;
    const fake = Deno.serve(
      { hostname: "127.0.0.1", port: 0, onListen() {} },
      async (request) => {
        const u = new URL(request.url);
        if (u.pathname === "/auth/v1/user") {
          const id =
            request.headers.get("authorization")?.replace("Bearer ", "") ?? "";
          return Response.json({
            id,
            email: `${id}@example.invalid`,
            email_confirmed_at: new Date().toISOString(),
          });
        }
        if (u.pathname.startsWith("/auth/v1/admin/users/")) {
          const id = u.pathname.split("/").at(-1);
          return Response.json({
            id,
            email: `${mailIdentityMatches ? id : "changed"}@example.invalid`,
            email_confirmed_at: new Date().toISOString(),
          });
        }
        if (u.pathname === "/rest/v1/club_runtime_members")
          return Response.json([{ club_id: state.club }]);
        if (u.pathname === "/rest/v1/club_runtime")
          return Response.json(
            u.searchParams.get("select") === "club_id"
              ? [{ club_id: state.club }]
              : u.searchParams.get("club_id")?.startsWith("in.")
                ? [{ club_id: state.club, state }]
                : { state },
          );
        if (u.pathname === "/rest/v1/rpc/commit_club_runtime") {
          const input = await request.json();
          if (conflict || input.expected_revision !== state.version) {
            conflict = false;
            return Response.json(
              { code: "40001", message: "Conflict" },
              { status: 409 },
            );
          }
          state = input.next_state;
          if (lostCommitResponse) {
            lostCommitResponse = false;
            return Response.json(
              { code: "08006", message: "Response lost" },
              { status: 500 },
            );
          }
          return Response.json(state.version);
        }
        if (u.pathname === "/rest/v1/rpc/reserve_club_email")
          return Response.json(true);
        if (u.pathname.startsWith("/storage/v1/object/")) {
          let path = u.pathname
            .slice("/storage/v1/object/".length)
            .replace(/^authenticated\//, "");
          if (request.method === "POST") {
            if (objects.has(path))
              return Response.json({ message: "Duplicate" }, { status: 409 });
            const body = await request.arrayBuffer();
            objects.set(path, new Uint8Array(body));
            uploads++;
            return Response.json({ Key: path });
          }
          if (request.method === "DELETE") {
            const body = await request.json();
            for (const prefix of body.prefixes)
              objects.delete(`${path}/${prefix}`);
            return Response.json([]);
          }
          const image = objects.get(path);
          return image
            ? new Response(image.slice(), {
                headers: { "content-type": "image/jpeg" },
              })
            : new Response("Not found", { status: 404 });
        }
        return new Response("Not found", { status: 404 });
      },
    );
    globalThis.fetch = async (input, init) => {
      const url = new URL(input instanceof Request ? input.url : String(input));
      if (url.hostname === "api.resend.com") {
        const body = JSON.parse(String(init?.body));
        assert(
          body.to[0] === `${outside}@example.invalid`,
          "Shop mail leaked to another recipient",
        );
        assert(
          body.text.includes("SHOP-") && body.text.includes("terms"),
          "Order confirmation lacks durable details",
        );
        assert(
          new Headers(init?.headers).get("idempotency-key")?.length === 64,
          "Mail idempotency missing",
        );
        delivered++;
        return Response.json({ id: "local-shop-mail" });
      }
      assert(
        url.hostname === "127.0.0.1",
        "Shop test attempted external access",
      );
      return originalFetch(input, init);
    };
    Deno.env.set("SUPABASE_URL", `http://127.0.0.1:${fake.addr.port}`);
    Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "local-shop-key");
    Deno.env.set("APP_ORIGINS", "http://localhost:4173");
    Deno.env.set("TTI_FUNCTION_PORT", "0");
    Deno.env.set("CLUB_JOB_TOKEN", "local-shop-jobs");
    Deno.env.delete("RESEND_API_KEY");
    Deno.env.delete("EMAIL_FROM");
    const { server: api } = await import("./club-api/index.ts"),
      { server: pub } = await import("./club-public/index.ts"),
      { server: jobs } = await import("./club-jobs/index.ts");
    const endpoint = `http://127.0.0.1:${api.addr.port}`,
      publicUrl = `http://127.0.0.1:${pub.addr.port}?club=${state.club}`;
    const call = async (
      actor: string,
      type?: string,
      data = {},
      version = state.version,
      id = crypto.randomUUID(),
    ) => {
      const r = await fetch(endpoint, {
        method: "POST",
        headers: {
          authorization: `Bearer ${actor}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          club: state.club,
          ...(type
            ? { command: { id, type, data, expectedVersion: version } }
            : {}),
        }),
      });
      return { status: r.status, body: await r.json() };
    };
    const save = async (
      type: string,
      data: Record<string, unknown>,
      actor = "demo-admin",
    ) => {
      const r = await call(actor, type, data);
      assert(r.status === 200, `${type}: ${JSON.stringify(r.body)}`);
      return r.body.state;
    };
    const upload = async (id: string, actor = "demo-admin", bytes = jpeg()) => {
      const form = new FormData();
      form.set("club", state.club);
      form.set("request", id);
      form.set("version", String(state.version));
      form.set(
        "photo",
        new File([bytes.slice()], "photo.jpg", { type: "image/jpeg" }),
      );
      const r = await fetch(endpoint, {
        method: "POST",
        headers: { authorization: `Bearer ${actor}` },
        body: form,
      });
      return { status: r.status, body: await r.json() };
    };
    const runMail = async () => {
      const r = await fetch(`http://127.0.0.1:${jobs.addr.port}`, {
        method: "POST",
        headers: { "x-club-job-token": "local-shop-jobs" },
      });
      assert(r.ok, "Shop scheduler failed");
      await r.text();
    };
    try {
      const hidden = await fetch(`${publicUrl}&format=shop`);
      assert(hidden.status === 404, "Historical shop is not off");
      await hidden.text();
      assert(
        (
          await call(outside, "feature_settings", {
            feature: "shop",
            enabled: true,
          })
        ).status !== 200,
        "Buyer enabled shop",
      );
      await save("feature_settings", { feature: "shop", enabled: true });
      await save("shop_settings", {
        sellerName: "Local Club",
        email: "seller@example.invalid",
        phone: "+353123456",
        address: "Collection hall",
        collection: "Collect at hall",
        terms: "Reviewed terms require acceptance",
        returns: "Contact seller about rights and faulty goods",
        paymentInstructions: "PRIVATE-BANK-INSTRUCTIONS",
        reservationHours: 72,
      });
      assert(
        (
          await call("demo-admin", "shop_image", {
            path: `${state.club}/forged.jpg`,
          })
        ).status !== 200,
        "JSON forged image proof",
      );
      const imageId = crypto.randomUUID();
      assert(
        (await upload(imageId, outside)).status !== 200 && uploads === 0,
        "Unauthorised upload wrote object",
      );
      assert(
        (
          await upload(
            imageId,
            "demo-admin",
            new TextEncoder().encode("<svg/>"),
          )
        ).status !== 200 && uploads === 0,
        "Disguised upload accepted",
      );
      assert((await upload(imageId)).status === 200, "Photo upload failed");
      assert(
        !new TextDecoder()
          .decode(objects.values().next().value)
          .includes("Exif"),
        "EXIF retained",
      );
      assert(
        (await upload(imageId)).status === 200 && Number(uploads) === 1,
        "Photo retry duplicated storage",
      );
      conflict = true;
      const conflictId = crypto.randomUUID();
      assert(
        (await upload(conflictId)).status !== 200 &&
          !objects.has(`club-shop-media/${state.club}/${conflictId}.jpg`),
        "Failed CAS leaked uploaded object",
      );
      // Commit may succeed even when its HTTP response is lost: never delete its committed image.
      lostCommitResponse = true;
      const committedId = crypto.randomUUID();
      const recovered = await upload(committedId);
      assert(
        recovered.status === 200 &&
          objects.has(`club-shop-media/${state.club}/${committedId}.jpg`),
        "Lost commit response deleted a registered photo",
      );
      await save("shop_product", {
        product: "shirt",
        name: "Local shirt",
        description: "Training apparel",
        category: "apparel",
        material: "Cotton",
        allowName: true,
        allowNumber: true,
        printingPrice: 300,
        imageIds: [imageId],
      });
      await save("shop_variant", {
        product: "shirt",
        variant: "blue-m",
        label: "Medium blue",
        size: "M",
        colour: "Blue",
        price: 2500,
        stock: 1,
        active: true,
      });
      await save("shop_publish", { product: "shirt", published: true });
      let photo = await fetch(`${publicUrl}&image=${imageId}`);
      assert(
        photo.ok && photo.headers.get("cache-control") === "no-store",
        "Published private-bucket photo unavailable",
      );
      await photo.arrayBuffer();
      photo = await fetch(`${publicUrl}&image=${committedId}`);
      assert(photo.status === 404, "Unattached photo made public");
      await photo.text();
      const orderData = {
        name: "Outside adult",
        adult: true,
        consent: true,
        personalisationApproved: true,
        termsRevision: state.shop!.settings.revision,
        lines: [
          {
            product: "shirt",
            variant: "blue-m",
            quantity: 1,
            expectedPrice: 2500,
            expectedPrintingPrice: 300,
            printedName: "PRIVATE-CHILD-NAME",
            printedNumber: "007",
          },
        ],
      };
      await save("shop_request", orderData, outside);
      await save("shop_request", orderData, outside2);
      assert(
        !state.people.some((p) => p.id === outside),
        "Customer became club member",
      );
      let view = (await call(outside)).body.state;
      assert(
        view.shop.orders.length === 1 &&
          !JSON.stringify(view).includes(`${outside2}@example.invalid`) &&
          !JSON.stringify(view).includes("PRIVATE-BANK-INSTRUCTIONS"),
        "Buyer projection leaked other buyer or premature payment instructions",
      );
      const [first, second] = state.shop!.orders,
        revision = state.version;
      const race = await Promise.all([
        call("demo-admin", "shop_accept", { order: first.id }, revision),
        call("demo-admin", "shop_accept", { order: second.id }, revision),
      ]);
      assert(
        race.filter((r) => r.status === 200).length === 1,
        "Last stock accepted twice",
      );
      const accepted = state.shop!.orders.find((o) => o.reserved)!;
      const other = state.shop!.orders.find((o) => !o.reserved)!;
      assert(
        (await call("demo-admin", "shop_accept", { order: other.id }))
          .status !== 200,
        "Last stock oversold after refresh",
      );
      await save("shop_variant", {
        product: "shirt",
        variant: "blue-m",
        label: "Medium blue",
        size: "M",
        colour: "Blue",
        price: 2000,
        stock: 1,
        active: true,
      });
      const catalogue = await (await fetch(`${publicUrl}&format=shop`)).json();
      assert(
        catalogue.products[0].variants[0].price === 2000 &&
          !JSON.stringify(catalogue).includes("PRIVATE-CHILD-NAME") &&
          !JSON.stringify(catalogue).includes("BANK"),
        "Public price/privacy projection incorrect",
      );
      assert(
        state.shop!.orders.every((o) => o.lines[0].unitPrice === 2500),
        "Price edit rewrote orders",
      );
      await save(
        "shop_cancel",
        { order: accepted.id, reason: "Release for stale quote test" },
        accepted.buyer,
      );
      assert(
        (await call(outside, "shop_request", orderData)).status !== 200,
        "Stale current price accepted",
      );
      await save("shop_accept", { order: other.id });
      const correctedPayment = {
        order: other.id,
        date: new Intl.DateTimeFormat("en-CA", {
          timeZone: "Europe/Dublin",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).format(new Date()),
        reference: "HTTP-bank-correction",
        method: "bank",
      };
      await save("shop_payment", { ...correctedPayment, amount: 1000 });
      await save("shop_reverse_receipt", {
        order: other.id,
        receipt: state.shop!.orders.find((o) => o.id === other.id)!.receipts[0]
          .id,
        reason: "Amount transcribed incorrectly",
      });
      await save("shop_payment", { ...correctedPayment, amount: 2800 });
      assert(
        state.shop!.orders.find((o) => o.id === other.id)!.receipts.length ===
          3 &&
          (
            await call("demo-admin", "shop_payment", {
              ...correctedPayment,
              amount: 1,
            })
          ).status !== 200,
        "Corrected-reference history or active duplicate protection failed",
      );
      state.notices = state.notices
        .filter((n) => n.kind === "shop_order" && n.to === outside)
        .slice(0, 1);
      Deno.env.set("RESEND_API_KEY", "fake-shop-mail");
      Deno.env.set("EMAIL_FROM", "shop@example.invalid");
      Deno.env.set("APP_URL", "https://app.example.invalid");
      await runMail();
      assert(
        delivered === 1,
        `Outside verified buyer mail not sent: ${JSON.stringify(state.notices.map((n) => ({ kind: n.kind, to: n.to, email: n.email, error: n.error })))}`,
      );
      await runMail();
      assert(delivered === 1, "Shop mail retry duplicated");
      state.notices[0].email = "pending";
      mailIdentityMatches = false;
      await runMail();
      assert(
        delivered === 1 && String(state.notices[0].email) === "suppressed",
        "Changed Auth email received old order data",
      );
      await save("feature_settings", { feature: "shop", enabled: false });
      const disabled = await fetch(`${publicUrl}&format=shop`);
      assert(disabled.status === 404, "Disabled catalogue accessible");
      await disabled.text();
      photo = await fetch(`${publicUrl}&image=${imageId}`);
      assert(photo.status === 404, "Disabled photo accessible");
      await photo.text();
      assert(
        (await call(outside, "shop_request", orderData)).status !== 200,
        "Disabled shop accepted direct request",
      );
      view = (await call(outside)).body.state;
      assert(
        view.shop.orders.length === 1 && view.shop.products.length === 0,
        "Disabled shop lost history or retained catalogue",
      );
      state.grants["demo-player"] = ["shop"];
      assert(
        (await upload(crypto.randomUUID(), "demo-player")).status === 200,
        "Granted seller could not upload",
      );
      state.grants["demo-player"] = [];
      assert(
        (await upload(crypto.randomUUID(), "demo-player")).status !== 200,
        "Revoked seller uploaded",
      );
      console.log(
        "Shop actual API/public/jobs/media acceptance completed using local synthetic services",
      );
    } finally {
      globalThis.fetch = originalFetch;
      await api.shutdown();
      await pub.shutdown();
      await jobs.shutdown();
      await fake.shutdown();
    }
  },
);

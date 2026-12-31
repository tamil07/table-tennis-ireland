import { holidayClosed, upgradeClubState } from "../../packages/domain/src/operations.ts";
// This test is deliberately separate from personal-laptop verification.
// CI supplies an isolated, migrated PostgreSQL database; Auth/PostgREST are local adapters.
import postgres from "npm:postgres@3.4.7";
import { demoClub } from "../../packages/domain/src/operations-demo.ts";
import type { ClubCommand } from "./_shared/domain/operations.ts";

function assert(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}
Deno.test(
  "real PostgreSQL + club API: cross-channel booking, concurrent requests, retry and role revocation",
  async (t) => {
    const value = Deno.env.get("TTI_TEST_DATABASE_URL");
    assert(
      value,
      "Set TTI_TEST_DATABASE_URL for an isolated migrated database (CI); never use the hosted project.",
    );
    const url = new URL(value);
    assert(
      ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) &&
        url.pathname.startsWith("/tti_test"),
      "Database integration tests require a loopback tti_test database.",
    );
    const sql = postgres(value, { max: 6, onnotice() {} });
    const state = demoClub();
    // The original pilot state predates the publicHolidays collection.
    delete (state as Partial<typeof state>).publicHolidays;
    state.club = crypto.randomUUID();
    const origins = ["http://127.0.0.1:4173", "http://127.0.0.1:4174"];
    const future = state.sessions.find((s) => s.start > Date.now() + 60000 && !holidayClosed(upgradeClubState(state), s.date))!;
    assert(future, "Synthetic future session missing.");
    let fake: Deno.HttpServer<Deno.NetAddr> | undefined;
    let api: Deno.HttpServer<Deno.NetAddr> | undefined;
    try {
      await sql`insert into public.clubs(id,slug,name,county,public_join_code) values (${state.club},${`test-${state.club}`},'Local integration','Cork',${state.club})`;
      await sql`insert into public.club_runtime(club_id,state) values (${state.club},${sql.json(JSON.parse(JSON.stringify(state)))})`;
      fake = Deno.serve(
        { hostname: "127.0.0.1", port: 0, onListen() {} },
        async (request) => {
          const u = new URL(request.url);
          if (u.pathname === "/auth/v1/user") {
            const actor = request.headers
              .get("authorization")
              ?.replace("Bearer ", "");
            if (
              ![
                "demo-admin",
                "demo-player",
                "demo-opponent",
                "outsider",
                "shop-buyer",
                "shop-buyer-two",
              ].includes(actor ?? "")
            )
              return Response.json(
                { message: "Invalid token" },
                { status: 401 },
              );
            return Response.json({
              id: actor,
              email: `${actor}@example.invalid`,
              email_confirmed_at: new Date().toISOString(),
            });
          }
          try {
            const data = await sql.begin(async (tx) => {
              await tx`set local role service_role`;
              if (u.pathname === "/rest/v1/rpc/commit_club_runtime") {
                const input = await request.json();
                const rows =
                  await tx`select public.commit_club_runtime(${input.p_club},${input.expected_revision},${tx.json(input.next_state)}) as revision`;
                return Number(rows[0].revision);
              }
              if (u.pathname === "/rest/v1/club_runtime_members") {
                const actor = u.searchParams.get("user_id")?.slice(3);
                return await tx`select club_id from public.club_runtime_members where user_id=${actor ?? ""}`;
              }
              if (u.pathname === "/rest/v1/club_runtime") {
                const id = u.searchParams.get("club_id")?.slice(3) ?? "";
                const rows =
                  await tx`select state,revision from public.club_runtime where club_id::text=${id}`;
                if (!rows.length)
                  throw Object.assign(new Error("Not found"), {
                    code: "PGRST116",
                  });
                return u.searchParams.get("select") === "revision"
                  ? { revision: Number(rows[0].revision) }
                  : { state: rows[0].state };
              }
              throw new Error("Unexpected test REST route");
            });
            return Response.json(data);
          } catch (error) {
            const e = error as Error & { code?: string };
            return Response.json(
              { code: e.code, message: e.message },
              { status: e.code === "40001" ? 409 : 400 },
            );
          }
        },
      );
      Deno.env.set("SUPABASE_URL", `http://127.0.0.1:${fake.addr.port}`);
      Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "isolated-local-test-key");
      Deno.env.set("APP_ORIGINS", origins.join(","));
      Deno.env.set("TTI_FUNCTION_PORT", "0");
      api = (await import("./club-api/index.ts")).server;
      const endpoint = `http://127.0.0.1:${api.addr.port}`;
      async function call(
        actor: string,
        command?: ClubCommand,
        origin = origins[0],
        extra: Record<string, unknown> = {},
      ) {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            authorization: `Bearer ${actor}`,
            origin,
            "content-type": "application/json",
          },
          body: JSON.stringify({ club: state.club, command, ...extra }),
        });
        return { status: response.status, body: await response.json() };
      }
      async function stored() {
        return (
          await sql`select state,revision from public.club_runtime where club_id=${state.club}`
        )[0];
      }
      const request = (actor: string): ClubCommand => ({
        id: `race-${actor}`,
        type: "booking",
        expectedVersion: 0,
        data: {
          session: future.id,
          action: { type: "request", playerId: actor, tableId: 7, place: 0 },
        },
      });
      let winner = "",
        accepted: ClubCommand;
      await t.step("legacy reads normalize the missing holiday collection without a database write", async () => {
        const before = await stored();
        const result = await call("demo-player");
        assert(result.status === 200 && Array.isArray(result.body.state.publicHolidays), "Legacy club read was not normalized.");
        const after = await stored();
        assert(Number(after.revision) === 0 && JSON.stringify(after.state) === JSON.stringify(before.state) && !("publicHolidays" in after.state), "Reading legacy state wrote to PostgreSQL.");
      });
      await t.step(
        "two website/app requests for one place yield one commit and one conflict",
        async () => {
          const actors = ["demo-player", "demo-opponent"];
          const results = await Promise.all(
            actors.map((actor, i) => call(actor, request(actor), origins[i])),
          );
          assert(
            results.filter((r) => r.status === 200).length === 1 &&
              results.filter((r) => r.status === 409).length === 1,
            "Race did not have one winner and one conflict.",
          );
          winner = actors[results.findIndex((r) => r.status === 200)];
          accepted = request(winner);
          const row = await stored();
          assert(
            Number(row.revision) === 1 &&
              row.state.board.requests.length === 1 &&
              row.state.board.requests[0].status === "confirmed",
            "Race duplicated database inventory.",
          );
          assert(
            row.state.attendance.length === 0,
            "Booking fabricated attendance.",
          );
        },
      );
      await t.step(
        "replayed command from another client is idempotent",
        async () => {
          assert(
            (await call(winner, accepted, origins[1])).status === 200,
            "Retry failed.",
          );
          assert(
            Number((await stored()).revision) === 1,
            "Retry committed twice.",
          );
        },
      );
      await t.step(
        "maintainer move in the app is visible from the website",
        async () => {
          const moved = await call(
            "demo-admin",
            {
              id: "move",
              type: "booking",
              expectedVersion: 1,
              data: {
                session: future.id,
                action: {
                  type: "move",
                  id: accepted.id,
                  tableId: 7,
                  place: 1,
                },
              },
            },
            origins[1],
          );
          assert(
            moved.status === 200,
            `Move failed: ${moved.body.error}`,
          );
          const website = await call(winner);
          const request = website.body.state.board.requests[0];
          assert(
            request.status === "confirmed" &&
              request.tableId === 7 &&
              request.place === 1,
            "Website did not see app move.",
          );
          const poll = await call(winner, undefined, origins[0], {
            version: 2,
          });
          assert(
            poll.body.unchanged === true,
            "Revision polling did not reconcile.",
          );
        },
      );
      await t.step(
        "revoked membership privileges are denied on the next API request",
        async () => {
          const grant = (
            id: string,
            permissions: string[],
            revision: number,
          ): ClubCommand => ({
            id,
            type: "grant",
            expectedVersion: revision,
            data: { player: "demo-player", permissions },
          });
          assert(
            (await call("demo-admin", grant("grant", ["membership"], 2)))
              .status === 200,
            "Grant failed.",
          );
          assert(
            (await call("demo-admin", grant("revoke", [], 3), origins[1]))
              .status === 200,
            "Revoke failed.",
          );
          const denied = await call("demo-player", {
            id: "revoked-plan",
            type: "plan",
            expectedVersion: 4,
            data: { name: "Forbidden", months: 1, price: 0, entitlement: "" },
          });
          assert(
            denied.status === 400 && denied.body.error.includes("permission"),
            "Revoked manager changed membership products.",
          );
          assert(
            Number((await stored()).revision) === 4,
            "Denied command changed the database.",
          );
        },
      );
      await t.step(
        "unrelated users and wrong clubs cannot disclose private membership records",
        async () => {
          const outsider = await call("outsider");
          assert(
            outsider.body.state.people.length === 0 &&
              outsider.body.state.memberships.length === 0,
            "Outsider saw private records.",
          );
          const other = await call("demo-player", undefined, origins[0], {
            club: crypto.randomUUID(),
          });
          assert(
            other.status === 400 && !other.body.state,
            "Wrong club resolved another club state.",
          );
        },
      );
      await t.step(
        "PostgreSQL rejects raw authenticated reads and duplicate place commits",
        async () => {
          let denied = false;
          try {
            await sql.begin(async (tx) => {
              await tx`set local role authenticated`;
              await tx`select state from public.club_runtime`;
            });
          } catch (error) {
            denied = (error as { code: string }).code === "42501";
          }
          assert(denied, "Authenticated client read the raw store.");
          const row = await stored();
          const next = structuredClone(row.state);
          next.version++;
          next.board.requests.push({
            ...next.board.requests[0],
            id: "different-request",
            playerId: "demo-guest",
          });
          let conflict = false;
          try {
            await sql.begin(async (tx) => {
              await tx`set local role service_role`;
              await tx`select public.commit_club_runtime(${state.club},4,${tx.json(next)})`;
            });
          } catch (error) {
            conflict = (error as { code: string }).code === "23514";
          }
          assert(
            conflict && Number((await stored()).revision) === 4,
            "Duplicate place modified inventory.",
          );
        },
      );
      await t.step(
        "partnered API booking commits and a second partner seat is rejected",
        async () => {
          const booked = await call("demo-player", {
            id: "partnered-booking",
            type: "booking",
            expectedVersion: 4,
            data: {
              session: future.id,
              action: {
                type: "request",
                playerId: "demo-junior",
                tableId: 8,
                place: 0,
                partnerName: "Partner Player",
              },
            },
          });
          assert(
            booked.status === 200,
            `Partnered booking failed: ${booked.body.error}`,
          );
          const row = await stored();
          const group = row.state.board.requests.filter(
            (request: { groupId?: string }) =>
              request.groupId === "partnered-booking",
          );
          assert(
            Number(row.revision) === 5 &&
              group.length === 2 &&
              group.some(
                (request: { playerId: string }) =>
                  request.playerId === "partner:partnered-booking",
              ),
            "Real API did not commit the partnered booking group.",
          );

          const next = structuredClone(row.state);
          next.version++;
          const partner = group.find(
            (request: { playerId: string }) =>
              request.playerId === "partner:partnered-booking",
          );
          next.board.requests.push({
            ...partner,
            id: "duplicate-partner-seat",
            tableId: 9,
            place: 0,
          });
          let rejected = false;
          try {
            await sql.begin(async (tx) => {
              await tx`set local role service_role`;
              await tx`select public.commit_club_runtime(${state.club},5,${tx.json(next)})`;
            });
          } catch (error) {
            rejected = (error as { code: string }).code === "23514";
          }
          assert(
            rejected && Number((await stored()).revision) === 5,
            "Duplicate partner seat was not rejected with 23514.",
          );
        },
      );
      await t.step("club-wide availability persists across clients without changing reservations", async () => {
        const before = await stored();
        const revision = Number(before.revision);
        const pause = { id: "database-pause", type: "booking_settings", expectedVersion: revision, data: { enabled: false } };
        assert((await call("demo-player", pause)).status !== 200, "Member changed availability.");
        assert((await call("demo-admin", pause)).status === 200, "Owner pause did not commit.");
        const paused = await stored();
        assert(Number(paused.revision) === revision + 1 && paused.state.settings.tableBookingsEnabled === false, "Pause not stored in PostgreSQL.");
        assert(JSON.stringify(paused.state.board.requests) === JSON.stringify(before.state.board.requests), "Pause changed reservations.");
        assert((await call("demo-player")).body.state.settings.tableBookingsEnabled === false, "Other client did not receive stored pause.");
        const denied = await call("demo-opponent", { id: "database-paused-booking", type: "booking", expectedVersion: revision + 1, data: { session: future.id, action: { type: "request", playerId: "demo-opponent", tableId: 9, place: 0 } } });
        assert(denied.status !== 200 && Number((await stored()).revision) === revision + 1, "Paused reservation modified the database.");
        assert((await call("demo-admin", { id: "database-enable", type: "booking_settings", expectedVersion: revision + 1, data: { enabled: true } })).status === 200, "Owner enable did not commit.");
        const enabled = await stored();
        assert(enabled.state.settings.tableBookingsEnabled === true && JSON.stringify(enabled.state.board.requests) === JSON.stringify(before.state.board.requests), "Re-enable changed reservations.");
      });
      await t.step("management invitations, flags and private contacts commit through the same SQL store", async () => {
        const command = async (type: string, data: Record<string, unknown>) => {
          const row = await stored();
          return { id: `management-${row.revision}`, type, data, expectedVersion: Number(row.revision) };
        };
        const before = await stored();
        assert((await call("demo-admin", await command("feature_settings", { feature: "applications", enabled: false }))).status === 200, "Feature switch SQL commit failed");
        assert((await call("demo-admin", await command("invite_manager", { email: "outsider@example.invalid", permissions: ["membership"] }))).status === 200, "Invitation SQL commit failed");
        const invitation = (await stored()).state.invitations[0];
        const acceptance = () => command("accept_invitation", { invitation: invitation.id, firstName: "New", lastName: "Manager", adult: true, consent: true });
        assert((await call("demo-player", await acceptance())).status !== 200, "Forwarded invitation committed");
        assert((await call("outsider", await acceptance(), origins[1])).status === 200, "Verified invitation could not be accepted from app");
        const directory = await sql`select user_id from public.club_runtime_members where club_id=${state.club} and user_id='outsider'`;
        assert(directory.length === 1 && (await stored()).state.grants.outsider.join() === "membership", "New manager was not indexed with correct club grants");
        assert((await call("demo-admin", await command("grant", { player: "outsider", permissions: [] }))).status === 200, "Accepted grant revocation failed");
        assert((await call("outsider", await command("plan", { name: "Forbidden" }))).status !== 200, "Revoked manager changed SQL store");
        assert((await call("outsider", await command("contacts", { player: "outsider", contacts: [{ id: "other", kind: "email", label: "Other", value: "private-alternate@example.invalid" }], primary: "other" }))).status === 200, "Private contact preference did not commit");
        assert(!JSON.stringify((await call("demo-player")).body.state).includes("private-alternate@example.invalid"), "Unrelated client saw alternate contact");
        const after = await stored();
        assert(after.state.settings.features.applications === false && after.state.people.find((p: { id: string }) => p.id === "outsider").primaryContact === "other", "Optional JSON fields were lost in SQL commit");
        assert(JSON.stringify(after.state.board.requests) === JSON.stringify(before.state.board.requests), "Management workflow changed booking inventory");
      });
      await t.step("shop stock CAS, outside-customer directory and price snapshots use real SQL", async () => {
        const command = async (type: string, data: Record<string, unknown>, id = crypto.randomUUID()): Promise<ClubCommand> => ({ id, type, data, expectedVersion: Number((await stored()).revision) });
        const save = async (type: string, data: Record<string, unknown>, actor = "demo-admin") => { const r = await call(actor, await command(type, data)); assert(r.status === 200, `${type}: ${JSON.stringify(r.body)}`); return r.body.state; };
        await save("feature_settings", { feature: "shop", enabled: true });
        await save("shop_settings", { sellerName: "SQL Club", email: "seller@example.invalid", phone: "+353123456", address: "SQL hall", collection: "Collect at hall", terms: "Staff acceptance required", returns: "Contact seller about cancellation", paymentInstructions: "Arrange externally", reservationHours: 72 });
        await save("shop_product", { product: "ball", name: "Ball box", description: "Training equipment", category: "equipment", material: "", printingPrice: 0, imageIds: [] });
        await save("shop_variant", { product: "ball", variant: "white", label: "White box", price: 1800, stock: 1, active: true });
        await save("shop_publish", { product: "ball", published: true });
        const input = { name: "Outside customer", adult: true, consent: true, termsRevision: (await stored()).state.shop.settings.revision, lines: [{ product: "ball", variant: "white", quantity: 1, expectedPrice: 1800, expectedPrintingPrice: 0 }] };
        const request = await command("shop_request", input);
        assert((await call("shop-buyer", request, origins[0])).status === 200, "Outside SQL order failed");
        const afterRequest = await stored();
        assert((await call("shop-buyer", request, origins[1])).status === 200 && Number((await stored()).revision) === Number(afterRequest.revision), "Cross-channel order retry duplicated");
        const directory = await sql`select user_id from public.club_runtime_members where club_id=${state.club} and user_id='shop-buyer'`;
        assert(directory.length === 1 && !afterRequest.state.people.some((p: {id: string}) => p.id === "shop-buyer"), "Customer directory missing or wrongly grants membership");
        await save("shop_request", input, "shop-buyer-two");
        const beforeRace = await stored(), [one, two] = beforeRace.state.shop.orders;
        const commands = [one, two].map((o: {id: string}) => ({ id: crypto.randomUUID(), type: "shop_accept", data: { order: o.id }, expectedVersion: Number(beforeRace.revision) }));
        const results = await Promise.all(commands.map(c => call("demo-admin", c)));
        assert(results.filter(r => r.status === 200).length === 1, "Real SQL accepted competing last-stock orders");
        const afterRace = await stored();
        assert(afterRace.state.shop.orders.filter((o: {reserved: boolean}) => o.reserved).length === 1, "Reservations exceeded stock");
        await save("shop_variant", { product: "ball", variant: "white", label: "White box", price: 1500, stock: 1, active: true });
        assert((await stored()).state.shop.orders.every((o: {lines: {unitPrice: number}[]}) => o.lines[0].unitPrice === 1800), "Price reduction rewrote old SQL snapshots");
        const otherView = (await call("demo-player")).body.state;
        assert(otherView.shop.orders.length === 0 && !JSON.stringify(otherView).includes("shop-buyer@example.invalid"), "SQL-backed view leaked buyer details");
        await save("feature_settings", { feature: "shop", enabled: false });
        assert((await call("shop-buyer", await command("shop_request", input))).status !== 200, "Disabled shop accepted SQL request");
        assert((await call("shop-buyer")).body.state.shop.orders.length === 1, "Disabled shop lost buyer history");
      });
    } finally {
      await api?.shutdown();
      await fake?.shutdown();
      await sql`delete from public.club_runtime where club_id=${state.club}`;
      await sql`delete from public.clubs where id=${state.club}`;
      await sql.end();
    }
  },
);

import { holidayClosed, upgradeClubState } from "../../packages/domain/src/operations.ts";
import { demoClub } from "../../packages/domain/src/operations-demo.ts";
function assert(value: unknown, message: string) {
  if (!value) throw new Error(message);
}
Deno.test(
  "HTTP authentication, authorization, stale writes and idempotency through the real club handler",
  async () => {
    let state = demoClub();
    const offlineId = "80000000-0000-4000-8000-000000000001",
      targetId = "80000000-0000-4000-8000-000000000002";
    let sourceAuthStatus = 404,
      targetAuthVerified = true,
      authChecks = 0;
    const fake = Deno.serve(
      { hostname: "127.0.0.1", port: 0, onListen() {} },
      async (request) => {
        const url = new URL(request.url);
        if (url.pathname.startsWith("/auth/v1/admin/users/")) {
          authChecks++;
          const id = url.pathname.split("/").at(-1);
          if (id === offlineId) {
            if (sourceAuthStatus !== 200)
              return Response.json(
                { msg: "User lookup failed", code: "user_not_found" },
                { status: sourceAuthStatus },
              );
            return Response.json({
              id,
              email: "",
              phone_confirmed_at: new Date().toISOString(),
            });
          }
          return Response.json({
            id,
            email: `${id}@example.invalid`,
            email_confirmed_at: targetAuthVerified
              ? new Date().toISOString()
              : null,
          });
        }
        if (url.pathname === "/auth/v1/user") {
          const actor =
            request.headers.get("authorization")?.replace("Bearer ", "") ?? "";
          if (!["demo-admin", "demo-player", "outsider", "claimant"].includes(actor))
            return Response.json({ message: "Invalid token" }, { status: 401 });
          return Response.json({
            id: actor,
            email: `${actor}@example.invalid`,
            email_confirmed_at: new Date().toISOString(),
          });
        }
        if (url.pathname === "/rest/v1/club_runtime_members")
          return Response.json([{ club_id: state.club }]);
        if (url.pathname === "/rest/v1/club_runtime")
          return Response.json(
            url.searchParams.get("select") === "revision"
              ? { revision: state.version }
              : url.searchParams.get("club_id")?.startsWith("in.")
                ? [{ club_id: state.club, state }]
                : url.searchParams.has("club_id")
                  ? { state }
                  : [{ state }],
          );
        if (url.pathname === "/rest/v1/rpc/commit_club_runtime") {
          const input = await request.json();
          if (
            input.expected_revision !== state.version ||
            input.p_club !== state.club
          )
            return Response.json(
              { code: "40001", message: "Conflict" },
              { status: 409 },
            );
          state = input.next_state;
          return Response.json(state.version);
        }
        return new Response("Not found", { status: 404 });
      },
    );
    Deno.env.set("SUPABASE_URL", `http://127.0.0.1:${fake.addr.port}`);
    Deno.env.set("SUPABASE_SERVICE_ROLE_KEY", "local-test-key");
    Deno.env.set("APP_ORIGINS", "http://localhost:4173");
    Deno.env.set("TTI_FUNCTION_PORT", "0");
    const { server } = await import("./club-api/index.ts");
    const endpoint = `http://127.0.0.1:${server.addr.port}`;
    const call = async (
      actor: string,
      command?: unknown,
      origin = "http://localhost:4173",
    ) => {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          authorization: `Bearer ${actor}`,
          origin,
          "content-type": "application/json",
        },
        body: JSON.stringify({ club: state.club, command }),
      });
      return { status: response.status, body: await response.json() };
    };
    try {
      assert(
        (await call("invalid")).status === 400,
        "Invalid bearer was accepted",
      );
      assert(
        (await call("demo-admin", undefined, "https://unapproved.invalid"))
          .status === 400,
        "Unknown origin accepted",
      );
      const outsider = await call("outsider");
      assert(
        outsider.body.state.memberships.length === 0,
        "Outsider saw memberships",
      );
      const denied = await call("demo-player", {
        id: "deny",
        type: "plan",
        expectedVersion: 0,
        data: { name: "Forbidden", months: 6, price: 0, entitlement: "" },
      });
      assert(
        denied.status === 400 && denied.body.error.includes("permission"),
        "Player created a membership plan",
      );
      const command = {
        id: "once-http",
        type: "plan",
        expectedVersion: 0,
        data: { name: "New type", months: 6, price: 100, entitlement: "" },
      };
      const saved = await call("demo-admin", command);
      assert(
        saved.status === 200 && state.version === 1,
        "Valid operation did not commit",
      );
      assert(
        (await call("demo-admin", command)).status === 200 &&
          state.plans.length === 2,
        "Retry duplicated the operation",
      );
      assert(
        (await call("demo-admin", { ...command, id: "stale" })).status === 409,
        "Stale operation did not return conflict",
      );
      const list = await fetch(endpoint, {
        method: "POST",
        headers: {
          authorization: "Bearer demo-player",
          "content-type": "application/json",
        },
        body: JSON.stringify({ list: true }),
      });
      assert(
        (await list.json()).clubs.length === 1,
        "My clubs not resolved from identity",
      );
      state.people.push({
        ...state.people[0],
        id: offlineId,
        name: "Offline test profile",
        email: "",
        emailVerified: false,
        accountLinked: false,
        alternateContacts: [{ id: "offline-contact", label: "Manual contact", kind: "email", value: "offline-contact@example.invalid" }],
        primaryContact: "offline-contact",
      });
      state.memberships.push({
        ...state.memberships[0],
        id: "offline-period",
        player: offlineId,
      });
      state.people.push({
        ...state.people[0],
        id: targetId,
        email: "target@example.invalid",
      });
      const claim = (id: string) => ({
        id,
        type: "claim_profile",
        expectedVersion: state.version,
        data: {
          source: offlineId,
          target: targetId,
          reason: "Local verified identity check",
        },
      });
      const noPermission = await call("demo-player", claim("claim-denied"));
      assert(
        noPermission.status === 400 && authChecks === 0,
        "Unprivileged caller queried authentication identities.",
      );
      sourceAuthStatus = 200;
      const sourceOwned = await call("demo-admin", claim("claim-phone-source"));
      assert(
        sourceOwned.status === 400 &&
          sourceOwned.body.error.includes("independently authenticated"),
        "Legacy phone-only Auth account was treated as an offline profile.",
      );
      sourceAuthStatus = 403;
      assert(
        (await call("demo-admin", claim("claim-unavailable"))).status === 400,
        "Auth lookup failure was treated as proof of an unclaimed source.",
      );
      sourceAuthStatus = 404;
      targetAuthVerified = false;
      assert(
        (await call("demo-admin", claim("claim-unverified"))).status === 400,
        "Stale verified snapshot bypassed current Auth verification.",
      );
      targetAuthVerified = true;
      const linked = await call("demo-admin", claim("claim-valid"));
      assert(
        linked.status === 200 && !state.people.some((p) => p.id === offlineId),
        "Verified offline claim failed.",
      );
      assert(state.people.find((p) => p.id === targetId)?.alternateContacts?.some((contact) => contact.id === "offline-contact"), "Verified profile claim lost alternate contact data.");
      assert(
        state.memberships.find((m) => m.id === "offline-period")?.player ===
          targetId,
        "Linking lost membership ownership/history.",
      );
      assert(
        (await call("demo-admin", claim("claim-valid"))).status === 200,
        "Retry of a completed profile claim was not idempotent.",
      );
      const availability = (enabled: boolean) => ({
        id: `availability-${enabled}-${state.version}`, type: "booking_settings",
        expectedVersion: state.version, data: { enabled },
      });
      assert((await call("demo-player", availability(false))).status === 400, "Member changed club booking availability.");
      const staleVersion = state.version;
      assert((await call("demo-admin", availability(false))).status === 200, "Owner could not pause bookings.");
      const refreshed = await call("demo-player");
      assert(refreshed.body.state.settings.tableBookingsEnabled === false, "Pause did not reach the other client projection.");
      const future = state.sessions.find((x) => x.start > Date.now() && !holidayClosed(upgradeClubState(state), x.date))!;
      const reserve = (expectedVersion: number) => ({ id: `paused-request-${expectedVersion}`, type: "booking", expectedVersion,
        data: { session: future.id, action: { type: "request", playerId: "demo-player", tableId: 7, place: 0 } } });
      assert((await call("demo-player", reserve(staleVersion))).status !== 200, "Stale pre-pause write succeeded.");
      const pausedWrite = await call("demo-player", reserve(state.version));
      assert(pausedWrite.status === 400 && pausedWrite.body.error.includes("paused"), "API did not enforce pause.");
      assert((await call("demo-admin", availability(true))).status === 200, "Owner could not enable bookings.");
      assert((await call("demo-player", reserve(state.version))).status === 200, "Eligible booking did not resume.");
      delete (state as Partial<typeof state>).publicHolidays;
      const legacyVersion = state.version;
      const savedBookings = JSON.stringify(state.board.requests);
      const legacyRead = await call("demo-player");
      assert(legacyRead.status === 200 && Array.isArray(legacyRead.body.state.publicHolidays), "Older saved state did not load compatibly.");
      assert(state.publicHolidays === undefined && state.version === legacyVersion, "A read changed stored legacy data.");
      assert((await call("demo-admin", availability(true))).status === 200, "Legacy-state enable still failed with undefined.find.");
      assert(Array.isArray(state.publicHolidays) && state.version === legacyVersion + 1 && JSON.stringify(state.board.requests) === savedBookings, "Authorized legacy upgrade lost reservations or revision integrity.");
      const mutate = (type: string, data: Record<string, unknown>) => ({ id: `workflow-${state.version}`, type, data, expectedVersion: state.version });
      assert((await call("demo-admin", mutate("feature_settings", { feature: "applications", enabled: false }))).status === 200, "Feature switch not saved through API");
      const application = await call("outsider", mutate("join", { firstName: "New", lastName: "Player", adult: true, consent: true }));
      assert(application.status === 400 && application.body.error.includes("paused"), "Paused application bypassed through API");
      assert((await call("demo-admin", mutate("invite_manager", { email: "outsider@example.invalid", permissions: ["membership"] }))).status === 200, "Unregistered manager invitation failed");
      const invitation = state.invitations!.at(-1)!;
      const accept = () => mutate("accept_invitation", { invitation: invitation.id, firstName: "New", lastName: "Manager", adult: true, consent: true, email: "outsider@example.invalid" });
      assert((await call("demo-player", accept())).status === 400, "Forwarded invitation or spoofed payload email granted access");
      assert((await call("outsider", accept())).status === 200, "Verified matching invitee could not accept");
      assert(state.grants.outsider.join() === "membership", "Wrong permissions after acceptance");
      assert((await call("demo-admin", mutate("grant", { player: "outsider", permissions: [] }))).status === 200, "Accepted manager could not be revoked");
      assert((await call("outsider", mutate("plan", { name: "Forbidden", months: 1, price: 0, entitlement: "" }))).status === 400, "Revoked manager retained authority");
      state.people.push({ ...state.people[0], id: offlineId, email: "", emailVerified: false, accountLinked: false, recordEmail: "claimant@example.invalid" });
      sourceAuthStatus = 200;
      assert((await call("demo-admin", mutate("invite_claim", { player: offlineId }))).status === 400, "Auth-owned source was invited for self claim");
      sourceAuthStatus = 403;
      assert((await call("demo-admin", mutate("invite_claim", { player: offlineId }))).status === 400, "Failed source lookup allowed invitation");
      sourceAuthStatus = 404;
      assert((await call("demo-admin", mutate("invite_claim", { player: offlineId }))).status === 200, "Offline claim invitation failed");
      const recordClaim = state.claims!.at(-1)!;
      const claimRecord = () => mutate("claim_record", { claim: recordClaim.id, adult: true, consent: true });
      const priorLookups = authChecks;
      assert((await call("demo-player", claimRecord())).status === 400 && authChecks === priorLookups, "Wrong recipient probed source Auth identity");
      sourceAuthStatus = 200;
      assert((await call("claimant", claimRecord())).status === 400, "Legacy Auth-owned source was claimed");
      sourceAuthStatus = 403;
      assert((await call("claimant", claimRecord())).status === 400, "Failed source lookup allowed claim");
      sourceAuthStatus = 404;
      const claimRequest = claimRecord();
      assert((await call("claimant", claimRequest)).status === 200, "Verified offline claim failed");
      const checksAfterClaim = authChecks;
      assert((await call("claimant", claimRequest)).status === 200 && authChecks === checksAfterClaim, "Claim retry repeated Auth lookup");
      (state as unknown as { publicHolidays: unknown }).publicHolidays = null;
      const invalid = await call("demo-admin");
      assert(invalid.status === 400 && invalid.body.error.includes("holiday") && state.publicHolidays === null, "Malformed holiday data was silently erased.");
    } finally {
      await server.shutdown();
      await fake.shutdown();
    }
  },
);

# Verification without cloud setup

31 December final shop/calendar source 708274f: 269 unit cases, 20 setup/helper cases, 11 backend cases and both complete synthetic clients plus intercepted-public timetable/shop browser checks pass locally. Actual local PostgreSQL fixtures/API suite passed (one parent, eleven steps); its disposable database/role were removed. `shop.integration.test.ts` uses fake local Auth/PostgREST/Storage and intercepted mail, including CAS stock contention, outsider scope, stale prices, EXIF/disguised uploads, ambiguous commit recovery, Auth email suppression, revocation and flag-off image/catalogue rejection. `scripts/shop-browser-check.mjs` runs seller/photo/outside-buyer/manual-payment/price/fulfilment/history flows under the existing synthetic-only guard. All four 708274f Quality jobs passed, including both clients/public browser and actual SQL; Cloudflare website publication passed separately. Provider/private acceptance remains tracked in DEPLOYMENT_STATUS/OpenSpec 35, not inferred from local checks.

4 December saved-state compatibility: source tests reproduce the undefined `.find` error with the original pilot shape missing `publicHolidays`. Added thirteen domain and seven adapter cases covering non-destructive defaults, preserved records/revision/unknown fields/closures, malformed-data refusal and read/write-response normalization. Local checks now pass **191 unit tests**, **20 setup/helper tests** and both complete synthetic browser/accessibility workflows. API/public/jobs and the isolated PostgreSQL fixtures exercise the old shape; read tests assert no persistence or revision bump. Current backend/CI/provider evidence and owner retry status remain in implementation-status and DEPLOYMENT_STATUS. No real club export is needed for these fixtures.

4 December booking availability: local checks passed **171 unit tests**, **20 setup/helper tests**, **9 backend cases** (three HTTP suites and six calendar-feed cases), both builds and both complete synthetic browser/accessibility workflows. `booking-availability.test.ts` covers pause/resume authorization, legacy defaults, existing-booking preservation, queue/offer rules, repeated enable without duplicate generated sessions and holiday/closure precedence. API/public HTTP tests cover persisted state projection, stale/new command refusal and cache behaviour; the isolated PostgreSQL suite adds stored-switch/cross-client checks. Source/CI/provider evidence remains separate in [implementation status](../openspec/changes/launch-cork-club-platform/implementation-status.md).

16 November membership correction: **100 unit tests** (92 domain, 8 adapter), **12 setup regressions** and the three HTTP suites pass. The expanded browser workflow checks adult/junior creation, separate editors and renewal history on both entry points. Current per-release results and hosted acceptance remain in [implementation status](../openspec/changes/launch-cork-club-platform/implementation-status.md); the older counts below describe their dated runs.

Verified 9 November 2026: **80 unit tests, 8 setup regressions, 3 HTTP suites, PostgreSQL integration (6 steps), both builds and both desktop/mobile browser workflows passed.** All four [CI jobs](https://github.com/tamil07/table-tennis-ireland/actions/runs/42616047886) passed for `fb07828`. Hosted Supabase remains untouched.

From a checkout with Git and Node 22 installed:

```bash
npm ci
npm run verify:local
```

This runs the type checks, unit tests, isolated setup-helper tests, both production builds, local backend HTTP tests, and automatic desktop/mobile browser workflows for both clients. It stages current backend rules automatically, downloads the free Deno test runtime and Chromium on first use when needed, chooses free loopback ports, starts/stops the test servers and removes its temporary builds. No Supabase/Cloudflare login, hosted database, paid account, manual server startup or Docker is required for this command. Initial downloads require internet access.

On Linux, Chromium may require system libraries. If the command reports missing libraries, run `npx playwright install --with-deps chromium` (may request your OS administrator password), then retry. Windows/macOS use the same npm command; do not copy office proxy/TLS settings.

Existing environment files are preserved. Browser tests force fake synthetic settings in temporary builds and refuse live mode. The ordinary `npm run check` step still validates/builds your configured deployment settings; it fails visibly if those settings contain server secrets. The browser stages do not replace deployable `dist` assets. Never remove a failing environment guard to get a successful result.

## Coverage and boundaries

| Layer | Checks | What it does not establish |
| --- | --- | --- |
| Domain unit tests | Membership/trials/dates, permissions/guardians, booking/resources, scoring/brackets, review/deadlines, reflections/privacy, notifications/retention | Hosted Auth, remote database or device behavior |
| Shared live adapter unit tests | Explicit activation, missing settings, failed reads/writes without synthetic fallback, revision refresh, account/club cache isolation, stable retry ID and denied exports | Browser OAuth/provider configuration |
| Setup-helper tests | Fresh private files, rerun preservation, safe browser keys, all documented local origins, owner ID/SQL quoting, function packaging, deterministic migrations and private schedule token | Permission to modify real cloud accounts |
| HTTP integration tests | Actual API/public/jobs handlers with local fake Auth/PostgREST/provider boundaries | Supabase gateway settings or real email delivery |
| PostgreSQL integration in CI | Actual API/domain commands and migration RPCs against PostgreSQL 17; simultaneous place requests, retry, app-to-website approval, revocation, unrelated/wrong club access, raw-read/duplicate-place refusal | Real Supabase Auth/PostgREST: these boundaries use explicit local adapters |
| Browser workflows | Built website **and** PWA; adult/junior creation, independent editors, unpaid periods and renewal history; guardian booking/approval, attendance/reports, scores/reflection privacy/review, coaching summaries; 390px/320px reflow and browser errors | Physical iPhones/Android, native stores, production distributed load |

Browser assertions await observable UI state instead of fixed delays. The preview launcher supports coloured CI/Windows output; failures include a scoped CI annotation and synthetic-only screenshot.

Screenshots are stored in ignored `test-results/`. GitHub CI uploads only synthetic screenshots with seven-day retention. Setup tests use temporary directories and fake identities/keys; they never read or overwrite your private app configuration. CI additionally applies the generated SQL-Editor bundle and fake-owner bootstrap twice to verify first-run and rerun behavior, then runs database permission tests.

Additional 12 November regressions cover production guard/rebuild entry points, wrong-project refusal, frontend-only preservation and offline doctor output. Setup/helper tests now total **12**; the earlier eight-test result above is historical.

## Smaller commands

| Command | Purpose |
| --- | --- |
| `npm run setup:doctor` | Offline, non-secret local configuration inventory; no provider calls |
| `npm run check` | Type checks, domain/adapter unit tests, setup tests and both deployment builds |
| `npm run test:setup` | Setup helper regressions only |
| `npm run test:edge` | Stage shared rules, Deno type checks and three local backend HTTP suites |
| `npm run test:browser:local` | Automatically build/serve/check both synthetic frontends; preserve deployment assets |
| `npm run test:browser` | Low-level check against an already running **synthetic** site; `APP_TEST_URL` selects it |

The PostgreSQL suite is deliberately a CI/developer check, not another personal-laptop setup prerequisite. It requires the CI Auth fixture and repository migrations in an isolated loopback database whose name begins `tti_test`; the test refuses other targets. Run with `TTI_TEST_DATABASE_URL` and `deno test --config supabase/functions/deno.json --allow-env --allow-net supabase/functions/database.integration.test.ts`. Never apply the fixture or fake-owner SQL to hosted Supabase.

## After local checks

Passing local/CI tests does not activate hosting. Follow [PERSONAL_LAPTOP_LAUNCH.md](PERSONAL_LAPTOP_LAUNCH.md) for fresh CLI authentication, reviewed hosted migrations, server secrets, real owner setup, exact callbacks/origins and independent website/app deployment. The owner-only live smoke test, real email, policies and backup restoration remain necessary. No paid coding agent is required to execute those documented steps.

import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import {
  attendanceReport,
  closureWarnings,
  coachingSummary,
  demoAccounts,
  localDay,
  may,
  membershipAt,
  addCalendarMonths,
  clubOverview,
  matchStatistics,
  occupiesPlace,
  defaultTimetable,
  DAY_NAMES,
  holidayYears,
  currentDublinYear,
  permissions,
  pilotClubId,
  represents,
  standings,
  clubFeatures,
  featureEnabled,
  invitationAvailable,
} from "@tti/domain";
const HOLIDAY_YEARS = holidayYears();
import type {
  ClubState,
  ClubCommand,
  Permission,
} from "@tti/domain";
import { ClubAuth } from "./ClubAuth";
import { BookingBoard } from "./booking/BookingBoard";
import { RescheduleBookingForm } from "./booking/RescheduleBookingForm";
import { AskProvider, useAsk } from "./AskDialog";
import { ContactPreferences } from "./ContactPreferences";
import { ClubShop } from "./ClubShop";
import { usePublishedClubStatus } from "./ClubPublished";
import {
  liveMode,
  readClub,
  readClubs,
  resolveClubCode,
  resetClub,
  sendClub,
  exportPerson,
  uploadShopPhoto,
} from "./club-client";

type NameSource = {
  name?: string;
  firstName?: string;
  lastName?: string;
  nickname?: string;
};
/** Common mobile country codes; the form sends the chosen code plus a national number. */
const MOBILE_COUNTRIES: [string, string][] = [
  ["+353", "Ireland (+353)"],
  ["+44", "United Kingdom (+44)"],
  ["+1", "United States / Canada (+1)"],
  ["+33", "France (+33)"],
  ["+49", "Germany (+49)"],
  ["+34", "Spain (+34)"],
  ["+39", "Italy (+39)"],
  ["+31", "Netherlands (+31)"],
  ["+61", "Australia (+61)"],
  ["+91", "India (+91)"],
];
/** Phone country + number, and date of birth. Stored as international format and a date. */
function contactFields(
  current?: { mobile?: string; dateOfBirth?: string },
  dateOfBirth: { required: boolean; label?: string } = { required: false },
) {
  const known = [...MOBILE_COUNTRIES]
    .sort((a, b) => b[0].length - a[0].length)
    .find(([code]) => current?.mobile?.startsWith(code));
  return [
    {
      key: "mobileCountry",
      label: "Mobile country",
      options: MOBILE_COUNTRIES,
      value: known?.[0] ?? "+353",
      optional: true,
    },
    {
      key: "mobileNumber",
      label: "Mobile number (e.g. 087 123 4567)",
      optional: true,
      value: known ? current?.mobile?.slice(known[0].length) : "",
    },
    {
      key: "dateOfBirth",
      label: dateOfBirth.label ?? "Date of birth",
      type: "date",
      optional: !dateOfBirth.required,
      value: current?.dateOfBirth,
    },
  ];
}

/** First name, second name and nickname; falls back to splitting a legacy full name. */
function nameFields(current?: NameSource) {
  return [
    {
      key: "firstName",
      label: "First name",
      value: current?.firstName ?? current?.name?.split(" ")[0],
    },
    {
      key: "lastName",
      label: "Second name (surname)",
      value: current?.lastName ?? current?.name?.split(" ").slice(1).join(" "),
    },
    {
      key: "nickname",
      label: "Nickname (what they go by)",
      optional: true,
      value: current?.nickname,
    },
  ];
}


type Field = {
  key: string;
  /** A checkbox the person must tick before the form can be sent. */
  required?: boolean;
  label: string;
  type?: string;
  step?: string;
  options?: [string, string][];
  value?: unknown;
  multiple?: boolean;
  optional?: boolean;
  when?: string;
};
const opt = (values: { id: string; name: string }[]): [string, string][] =>
  values.map((v) => [v.id, v.name]);
const choice = (values: string[]): [string, string][] =>
  values.map((v) => [v, v.replaceAll("_", " ")]);
function OperationForm({
  title,
  fields,
  submit,
  label = "Save",
  busy,
  collapsible = false,
  openInitially = false,
  autoEnd,
}: {
  title: string;
  fields: Field[];
  /** Sets the end date (last day inclusive) from the start date and the chosen membership type. */
  autoEnd?: { start: string; plan: string; end: string; months: Record<string, number> };
  submit: (data: Record<string, unknown>) => Promise<boolean>;
  label?: string;
  busy: boolean;
  collapsible?: boolean;
  openInitially?: boolean;
}) {
  const [toggles, setToggles] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState(openInitially || !collapsible);
  const body = (
    <form
      className="ops-form mt-4 grid gap-3 border-t border-ops-line py-5 lg:grid-cols-2"
      aria-label={title}
      onChange={(event) => {
        const field = event.target;
        if (autoEnd && (field.name === autoEnd.start || field.name === autoEnd.plan)) {
          const elements = event.currentTarget.elements;
          const start = (elements.namedItem(autoEnd.start) as HTMLInputElement | null)?.value ?? "";
          const plan = (elements.namedItem(autoEnd.plan) as HTMLSelectElement | null)?.value ?? "";
          const months = autoEnd.months[plan];
          const end = elements.namedItem(autoEnd.end) as HTMLInputElement | null;
          if (end && /^\d{4}-\d{2}-\d{2}$/.test(start) && months) {
            // The period ends the day before the same day-of-month in the later month.
            end.value = new Date(Date.parse(addCalendarMonths(start, months)) - 86400000)
              .toISOString()
              .slice(0, 10);
          }
        }
        if (field instanceof HTMLInputElement && field.type === "checkbox")
          setToggles((current) => ({
            ...current,
            [field.name]: field.checked,
          }));
      }}
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget,
          source = new FormData(form),
          data: Record<string, unknown> = {};
        for (const f of fields)
          data[f.key] = f.multiple
            ? source.getAll(f.key)
            : f.type === "checkbox"
              ? source.has(f.key)
              : f.type === "number"
                ? Number(source.get(f.key))
                : String(source.get(f.key) ?? "");
        void submit(data);
      }}
    >
      {!collapsible && <h4 className="m-0 text-base font-semibold text-ops-ink lg:col-span-2">{title}</h4>}
      {fields
        .filter(
          (f) =>
            !f.when ||
            (toggles[f.when] ??
              fields.find((item) => item.key === f.when)?.value === true),
        )
        .map((f) => (
          <label
            key={f.key}
            className={`grid min-w-0 gap-1.5 text-sm font-medium text-ops-ink ${f.type === "textarea" || f.multiple ? "lg:col-span-2" : ""}`}
          >
            {f.label}
            {f.options ? (
              <select
                aria-label={f.label}
                className="w-full min-w-0 rounded-md border border-ops-line bg-white px-3 py-2 text-ops-ink"
                name={f.key}
                disabled={busy}
                required={!f.optional}
                multiple={f.multiple}
                defaultValue={
                  f.multiple
                    ? ((f.value as string[]) ?? [])
                    : String(f.value ?? "")
                }
              >
                {!f.multiple && <option value="">Select…</option>}
                {f.options.map(([value, name]) => (
                  <option key={value} value={value}>
                    {name}
                  </option>
                ))}
              </select>
            ) : f.type === "textarea" ? (
              <textarea
                aria-label={f.label}
                className="w-full min-w-0 rounded-md border border-ops-line bg-white px-3 py-2 text-ops-ink"
                name={f.key}
                disabled={busy}
                required={!f.optional}
                maxLength={
                  f.key === "body" || f.key === "policy" ? 10000 : 2000
                }
                defaultValue={String(f.value ?? "")}
              />
            ) : f.type === "checkbox" ? (
              <input
                aria-label={f.label}
                type="checkbox"
                name={f.key}
                disabled={busy}
                required={f.required === true}
                defaultChecked={f.value === true}
              />
            ) : (
              <input
                aria-label={f.label}
                name={f.key}
                disabled={busy}
                type={f.type ?? "text"}
                className="w-full min-w-0 rounded-md border border-ops-line bg-white px-3 py-2 text-ops-ink"
                required={!f.optional}
                defaultValue={String(f.value ?? "")}
                step={f.type === "number" ? (f.step ?? "1") : undefined}
              />
            )}
          </label>
        ))}
      <button
        disabled={busy}
        className="btn-primary justify-self-start lg:col-span-2"
      >
        {busy ? "Saving…" : label}
      </button>
    </form>
  );
  if (!collapsible) return body;
  return (
    <section className="ops-disclosure">
      <button type="button" className="ops-disclosure__toggle btn-secondary" aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        {title}<span aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      {open && body}
    </section>
  );
}
function exportJson(value: unknown, file: string) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = file;
  a.click();
  URL.revokeObjectURL(url);
}
function inDublin(value: string) {
  const day = value.slice(0, 10);
  const noon = new Date(`${day}T12:00:00Z`);
  const offset = new Intl.DateTimeFormat("en", {
    timeZone: "Europe/Dublin",
    timeZoneName: "shortOffset",
  })
    .formatToParts(noon)
    .find((x) => x.type === "timeZoneName")!.value;
  return new Date(
    Date.parse(`${value}:00Z`) -
      Number(offset.replace("GMT", "") || 0) * 3600000,
  ).toISOString();
}
const scan = new URLSearchParams(
  typeof location === "undefined" ? "" : location.hash.slice(1),
);
const scannedCode = scan.get("code") ?? "",
  scannedSession = scan.get("session") ?? "";
if (scannedCode) history.replaceState(null, "", location.pathname);

export function ClubPortal(props: { club?: string; suggestedPolicy?: string }) {
  return (
    <AskProvider>
      <ClubPortalContent {...props} />
    </AskProvider>
  );
}

function ClubPortalContent({
  club: initialClub = pilotClubId,
  suggestedPolicy,
}: {
  club?: string;
  suggestedPolicy?: string;
}) {
  const { ask, confirmAction } = useAsk();
  const publishedStatus = usePublishedClubStatus();
  const [invitationId, setInvitationId] = useState(scan.get("invite") ?? "");
  const [membershipArea, setMembershipArea] = useState("people");
  const [periodQuery, setPeriodQuery] = useState("");
  const [holidayYear, setHolidayYear] = useState(() => currentDublinYear()),
    [club, setClub] = useState(scan.get("club") ?? initialClub),
    [clubList, setClubList] = useState<{ actor: string | null; clubs: { id: string; name: string; status?: string }[] } | null>(null);
  const [actor, setActor] = useState<string | null>(
    liveMode ? null : "demo-admin",
  );
  const clubs = clubList?.actor === actor ? clubList.clubs : [];
  const setClubs = (value: { id: string; name: string; status?: string }[]) => setClubList({ actor, clubs: value });
  const context = useRef({ actor, club });
  if (context.current.actor !== actor || context.current.club !== club) context.current = { actor, club };
  const [snapshot, setSnapshot] = useState<{ actor: string | null; club: string; state: ClubState } | null>(null);
  const state = snapshot?.actor === actor && snapshot?.club === club ? snapshot.state : null;
  const setState = (value: ClubState | null) => setSnapshot(value ? { actor, club, state: value } : null);
  const [tab, setTab] = useState(
      [
        "overview",
        "booking",
        "people",
        "attendance",
        "sessions",
        "timetable",
        "matches",
        "tournaments",
        "coaching",
        "communications",
        "management",
      ].includes(scan.get("view") ?? "")
        ? scan.get("view")!
        : "overview",
    ),
    [message, setMessage] = useState(""),
    [toastPaused, setToastPaused] = useState(false),
    [busy, setBusy] = useState(false);
  const successfulMessage = busy || message.toLowerCase().includes("saved");
  useEffect(() => {
    if (!message || !successfulMessage || toastPaused || busy) return;
    const timer = setTimeout(() => setMessage(""), 6000);
    return () => clearTimeout(timer);
  }, [message, successfulMessage, toastPaused, busy]);
  const [last, setLast] = useState<ClubCommand | null>(null),
    [personEdit, setPersonEdit] = useState(""),
    [planEdit, setPlanEdit] = useState(""),
    [membershipEdit, setMembershipEdit] = useState(""),
    [membershipMode, setMembershipMode] = useState<"new" | "correct" | "renew">(
      "new",
    ),
    [formResets, setFormResets] = useState<Record<string, number>>({}),
    [peopleQuery, setPeopleQuery] = useState(""),
    [peopleShown, setPeopleShown] = useState(25),
    [qrImage, setQrImage] = useState(""),
    [qrUntil, setQrUntil] = useState(0),
    [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sessionId, setSessionId] = useState(scannedSession),
    [dateFrom, setDateFrom] = useState(localDay(Date.now() - 30 * 86400000)),
    [dateTo, setDateTo] = useState(localDay(Date.now())),
    [eventFilter, setEventFilter] = useState(scan.get("event") ?? "");
  const [attendanceCode, setAttendanceCode] = useState(scannedCode);
  const [now, setNow] = useState(Date.now());
  const [reportPeriod, setReportPeriod] = useState<
    "daily" | "weekly" | "monthly"
  >("daily");
  const [coachingPlayers, setCoachingPlayers] = useState<string[]>([]);
  useEffect(() => {
    const consume = () => {
      const params = new URLSearchParams(location.hash.slice(1));
      const view = params.get("view");
      if (
        view &&
        [
          "overview",
          "booking",
          "people",
          "attendance",
          "sessions",
          "timetable",
          "matches",
          "tournaments",
          "coaching",
          "communications",
          "management",
        ].includes(view)
      )
        setTab(view);
      if (params.get("event")) setEventFilter(params.get("event")!);
      if (params.get("club")) setClub(params.get("club")!);
      if (params.get("invite")) setInvitationId(params.get("invite")!);
      if (view) document.getElementById("club-portal")?.scrollIntoView({ block: "start" });
      if (!params.get("code")) return;
      setAttendanceCode(params.get("code")!);
      setSessionId(params.get("session") ?? "");
      if (params.get("club")) setClub(params.get("club")!);
      setTab("attendance");
      history.replaceState(null, "", location.pathname);
    };
    if (scannedCode) setTab("attendance");
    window.addEventListener("hashchange", consume);
    return () => window.removeEventListener("hashchange", consume);
  }, []);
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  useEffect(() => {
    let active = true;
    if (liveMode && actor)
      void readClubs()
        .then((value) => { if (active) setClubs(value); })
        .catch(() => { if (active) setMessage("Unable to load My clubs."); });
    else setClubs([]);
    return () => { active = false; };
  }, [actor]);
  async function refresh() {
    if (!actor) return;
    const requestContext = context.current;
    try {
      const value = await readClub(club, actor);
      if (context.current !== requestContext) return;
      setState(value);
    } catch (e) {
      if (context.current !== requestContext) return;
      setMessage(e instanceof Error ? e.message : "Unable to load.");
    }
  }
  useEffect(() => {
    setState(null);
    setBusy(false);
    setMessage("");
    setPersonEdit("");
    setPlanEdit("");
    setMembershipEdit("");
    setMembershipMode("new");
    setLast(null);
    setQrImage("");
    if (!actor) return;
    let alive = true;
    const reload = async () => {
      try {
        const value = await readClub(club, actor);
        if (alive) setState(value);
      } catch (e) {
        if (alive)
          setMessage(
            e instanceof Error ? e.message : "Connection unavailable.",
          );
      }
    };
    void reload();
    const timer = setInterval(() => {
      setNow(Date.now());
      void reload();
    }, 15000);
    const listener = () => {
      void reload();
    };
    window.addEventListener("storage", listener);
    window.addEventListener("tti-local-change", listener);
    return () => {
      alive = false;
      clearInterval(timer);
      window.removeEventListener("storage", listener);
      window.removeEventListener("tti-local-change", listener);
    };
  }, [actor, club]);
  async function act(
    type: string,
    data: Record<string, unknown>,
    retry?: ClubCommand,
  ) {
    if (!actor || busy) return false;
    const requestContext = context.current;
    setBusy(true);
    const command = retry ?? {
      id: crypto.randomUUID(),
      type,
      data,
      expectedVersion: state?.version,
    };
    setLast(command);
    try {
      const result = await sendClub(club, actor, command);
      if (context.current !== requestContext) return false;
      setState(result.state);
      setMessage(
        liveMode
          ? "Saved to the club service."
          : "Saved in this synthetic browser workspace. No real email or reservation was created.",
      );
      setLast(null);
      if (["person", "plan", "membership"].includes(type)) {
        setFormResets((values) => ({
          ...values,
          [type]: (values[type] ?? 0) + 1,
        }));
        if (type === "person") setPersonEdit("");
        if (type === "plan") setPlanEdit("");
        if (type === "membership") {
          setMembershipEdit("");
          setMembershipMode("new");
        }
      }
      if (type === "accept_invitation") setInvitationId("");
      if (result.qr) {
        const url = `${location.origin}${location.pathname}#club=${club}&session=${data.session}&code=${result.qr}`;
        const image = await QRCode.toDataURL(url, { width: 320, margin: 2 });
        if (context.current !== requestContext) return false;
        setQrImage(image);
        setQrUntil(
          Math.min(
            Date.now() + 90000,
            result.state.sessions.find((s) => s.id === data.session)?.end ??
              Infinity,
          ),
        );
      }
      return true;
    } catch (e) {
      if (context.current !== requestContext) return false;
      setMessage(
        e instanceof Error
          ? e.message
          : "Unable to save. Refresh before retrying.",
      );
      return false;
    } finally {
      if (context.current === requestContext) setBusy(false);
    }
  }
  const can = (permission: Permission) =>
    Boolean(state && actor && may(state, actor, permission));
  async function uploadProductPhoto(file: File, id: string) {
    if (!actor || !state || busy) return false;
    const requestContext = context.current;
    setBusy(true);
    try {
      const result = await uploadShopPhoto(club, actor, file, state.version, id);
      if (context.current !== requestContext) return false;
      setState(result.state);
      setMessage(liveMode ? "Product photo saved." : "Synthetic product photo saved in this browser only.");
      return true;
    } catch (e) {
      if (context.current === requestContext) setMessage(e instanceof Error ? e.message : "Unable to upload photo.");
      return false;
    } finally { if (context.current === requestContext) setBusy(false); }
  }
  const title = (id: string) =>
    state?.people.find((p) => p.id === id)?.name ?? "Reserved player";
  const family =
    state?.people.filter((p) => actor && represents(state, actor, p.id)) ?? [];
  const playerOptions = opt(state?.people ?? []),
    familyOptions = opt(family);
  const session =
    state?.sessions.find((s) => s.id === sessionId) ??
    state?.sessions.find((s) => s.start > now) ??
    state?.sessions[0];
  useEffect(() => {
    if (!qrImage || !session || !can("attendance") || busy) return;
    const timer = setInterval(() => {
      void act("issue_qr", { session: session.id });
    }, 60000);
    return () => clearInterval(timer);
  }, [qrImage, session?.id, actor, busy]);
  const sessions = (state?.sessions ?? [])
    .filter((s) => !s.cancelled)
    .map(
      (s) =>
        [
          s.id,
          `${s.label} · ${new Date(s.start).toLocaleString("en-IE", { timeZone: "Europe/Dublin" })}`,
        ] as [string, string],
    );
  const selectedPerson = state?.people.find((p) => p.id === personEdit),
    selectedPlan = state?.plans.find((p) => p.id === planEdit),
    selectedMembership = state?.memberships.find(
      (m) => m.id === membershipEdit,
    );
  const nextDay = (day: string) =>
    new Date(Date.parse(day) + 86400000).toISOString().slice(0, 10);
  const renewalStart = selectedMembership
    ? nextDay(selectedMembership.end)
    : localDay(now);
  const renewalPlan = state?.plans.find(
    (p) => p.id === selectedMembership?.plan && p.active,
  );
  function form(
    title: string,
    type: string,
    fields: Field[],
    transform?: (data: Record<string, unknown>) => Record<string, unknown>,
  ) {
    const autoEnd =
      type === "membership" && membershipMode !== "correct" && fields.some((x) => x.key === "plan") && fields.some((x) => x.key === "end")
        ? {
            start: "start",
            plan: "plan",
            end: "end",
            months: Object.fromEntries((state?.plans ?? []).map((p) => [p.id, p.months])) as Record<string, number>,
          }
        : undefined;
    return (
      <OperationForm
        autoEnd={autoEnd}
        key={`${tab}:${title}:${type === "person" ? personEdit : type === "plan" ? planEdit : type === "membership" ? `${membershipEdit}:${membershipMode}` : ""}:${formResets[type] ?? 0}`}
        title={title}
        fields={fields}
        busy={busy}
        collapsible={
          title !== "Apply to join the club" &&
          !((type === "person" && personEdit) || (type === "plan" && planEdit) || (type === "membership" && membershipEdit))
        }
        openInitially={Boolean((type === "person" && personEdit) || (type === "plan" && planEdit) || (type === "membership" && membershipEdit))}
        submit={(d) => act(type, transform ? transform(d) : d)}
      />
    );
  }
  const dateField = (
    key: string,
    label: string,
    value = localDay(Date.now()),
  ): Field => ({ key, label, type: "date", value });
  const playerField = (all = false): Field => ({
    key: "player",
    label: "Player",
    options: all ? playerOptions : familyOptions,
    value: all ? "" : family[0]?.id,
  });
  const eventOptions: [string, string][] =
    state?.events.map((e) => [e.id, e.name]) ?? [];
  // Grouped by how often people use each area. Each item is shown only to the roles that use it.
  const isStaff =
    can("access") || can("content") || can("membership") || can("booking") ||
    can("events") || can("communications") || can("privacy") || can("shop");
  const navGroups: [string, [string, string, boolean][]][] = [
    ["Start", [["overview", "Overview", true], ["communications", "Messages", true]]],
    ["Play", [
      ["booking", "Table bookings", true],
      ["attendance", "Attendance", can("attendance") || can("coach") || family.length > 0],
      ["sessions", "Sessions & hall", !state || featureEnabled(state, "sessions") || can("events") || can("coach")],
      ["timetable", "Timetable", can("events") || can("coach")],
    ]],
    ["People", [
      ["people", "People & memberships", can("membership")],
      ["shop", state && featureEnabled(state, "shop") ? "Club shop" : "Orders", Boolean(state && (featureEnabled(state, "shop") || can("shop") || state.shop?.orders.some(o => o.buyer === actor)))],
    ]],
    ["Competition", [
      ["matches", "Matches", true],
      ["tournaments", "Tournaments", true],
      ["coaching", "Coaching", true],
    ]],
    ["Club admin", [["management", "Management", isStaff]]],
  ];
  // Headings are entries whose id starts with "__"; the list renders them as labels, not buttons.
  const nav: [string, string][] = navGroups.flatMap(([heading, items]) => {
    const shown = items.filter(([, , visible]) => visible).map(([id, label]) => [id, label] as [string, string]);
    return shown.length ? [[`__${heading}`, heading] as [string, string], ...shown] : [];
  });
  // Phone bottom bar: four destinations and More (the full menu).
  const quick: [string, string][] = [
    ["overview", "Home"],
    ["booking", "Tables"],
    ...(can("attendance") || can("coach") || family.length > 0 ? [["attendance", "Check in"] as [string, string]] : []),
    ["communications", "Inbox"],
  ].slice(0, 4) as [string, string][];
  // Applications need the club's privacy contact and approved policy. Until both are set, the form is hidden.
  const applicationsReady = Boolean(state?.settings.privacy && state?.settings.policy);
  const overview = state && actor ? clubOverview(state, actor, now) : null;
  const needsApplication = Boolean(state && actor && (!state.people.some((p) => p.id === actor) || state.people.find((p) => p.id === actor)?.status === "subscriber"));
  const report = state ? attendanceReport(state, dateFrom, dateTo) : null;
  const summary = state
    ? coachingSummary(state, eventFilter, dateFrom, dateTo, coachingPlayers)
    : null;
  return (
    <section
      className="club-ops mx-auto max-w-[1160px] px-5 py-16 text-ops-ink"
      id="club-portal"
      aria-labelledby="portal-title"
    >
      <span id="booking" aria-hidden="true" />
      <header>
        <p className="text-[11px] uppercase tracking-[0.14em] text-ops-muted">
          {liveMode ? "Club service" : "Interactive workspace · synthetic data"}
        </p>
        <h2 id="portal-title">Your club, together.</h2>
        <p>Table bookings for open practice, membership, attendance and play in one place.</p>
      </header>
      {!liveMode && (
        <div className="ops-notice my-5">
          <strong>
            Synthetic workspace — no real accounts, shared bookings or email
            delivery.
          </strong>
          <p>
            Try management, coach, parent and opponent roles. Changes stay in
            this browser. Do not enter real personal data.
          </p>
          <label>
            Preview role
            <select
              value={actor ?? ""}
              onChange={(e) => {
                setActor(e.target.value);
                setMessage("");
              }}
            >
              {demoAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <button
            onClick={() => {
              resetClub();
              void refresh();
            }}
          >
            Reset synthetic workspace
          </button>
        </div>
      )}
      <ClubAuth
        onUser={setActor}
        googleEnabled={publishedStatus.features.google !== false}
        returnTo={`#club=${club}&view=${tab}${eventFilter ? `&event=${encodeURIComponent(eventFilter)}` : ""}${invitationId ? `&invite=${encodeURIComponent(invitationId)}` : ""}`}
      />
      {liveMode && (
        <form
          className="ops-form"
          aria-label="Find a club"
          onSubmit={(e) => {
            e.preventDefault();
            const code = String(new FormData(e.currentTarget).get("join"));
            void resolveClubCode(code)
              .then((result) => {
                setClub(result.id);
                setMessage(
                  `Selected ${result.name}. Sign in to apply; a join code does not activate membership.`,
                );
              })
              .catch((e) => setMessage(e.message));
          }}
        >
          <label>
            Club join code
            <input name="join" maxLength={30} required placeholder="LEESIDE" />
          </label>
          <button>Find club</button>
        </form>
      )}
      {liveMode && !online && (
        <p role="alert">
          Offline. Displayed records may be stale; changes are not confirmed
          until saved by the club service. Reconnect and refresh before
          continuing.
        </p>
      )}
      {liveMode && actor && (
        <label>
          My clubs
          <select
            value={club}
            onChange={(e) => {
              setClub(e.target.value);
              setSessionId("");
            }}
          >
            {!clubs.some((c) => c.id === club) && (
              <option value={club}>Leeside — join or open</option>
            )}
            {clubs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ·{" "}
                {state?.club === c.id && state.people.some(p => p.id === actor)
                  ? membershipAt(state, actor, localDay(now))
                  : (c.status === "shop_customer" ? "Shop customer" : c.status ?? "none")}
              </option>
            ))}
          </select>
        </label>
      )}
      {(busy || message) && (
        <div className={`ops-toast ${successfulMessage ? "" : "ops-toast--error"}`} role={successfulMessage ? "status" : "alert"} aria-live={successfulMessage ? "polite" : "assertive"} onMouseEnter={() => setToastPaused(true)} onMouseLeave={() => setToastPaused(false)} onFocusCapture={() => setToastPaused(true)} onBlurCapture={() => setToastPaused(false)}>
          <span>{busy ? "Saving…" : message}</span>
          {!busy && <button type="button" aria-label="Close message" onClick={() => setMessage("")}>Close</button>}
        </div>
      )}
      {last && !busy && (
        <button onClick={() => void act(last.type, last.data, last)}>
          Retry same request
        </button>
      )}
      {actor && (
        <button className="mb-4" onClick={() => void refresh()}>
          Reload latest changes
        </button>
      )}
      {state && actor && (
        <>
          {state.website && (
            <a href={state.website} target="_blank" rel="noopener noreferrer">
              Open {state.name} website ↗
            </a>
          )}
          <details>
            <summary>Club privacy and safeguarding information</summary>
            <p>Privacy: {state.settings.privacy || "Not configured"}</p>
            <p>
              Safeguarding: {state.settings.safeguarding || "Not configured"}
            </p>
            <p style={{ whiteSpace: "pre-wrap" }}>
              {state.settings.policy ||
                "Policy not configured. Contact the club before applying."}
            </p>
          </details>
          <div className="ops-shell mt-3 grid grid-cols-1 items-start gap-7 lg:grid-cols-[220px_minmax(0,1fr)]">
          <button
            type="button"
            className="ops-mobile-menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="club-workspace-menu"
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            Menu · {nav.find(([id]) => id === tab)?.[1] ?? "Club workspace"}
            <span aria-hidden="true">{mobileMenuOpen ? "▴" : "▾"}</span>
          </button>
          <nav
            id="club-workspace-menu"
            aria-label="Club workspace"
            className={`ops-workspace-nav sticky top-3 m-0 flex flex-col gap-1 rounded-[14px] border border-ops-line bg-white p-2.5 ${mobileMenuOpen ? "ops-workspace-nav--open" : ""}`}
          >
            {nav.map(([id, label]) => id.startsWith("__") ? (
              <p key={id} className="mt-2 px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-ops-muted first:mt-0">{label}</p>
            ) : (
              <button
                key={id}
                type="button"
                className="rounded-[9px] border-0 bg-transparent px-3 py-2.5 text-left font-semibold text-ops-ink hover:bg-ops-soft aria-pressed:bg-ops-primary aria-pressed:text-on-primary"
                aria-pressed={tab === id}
                onClick={() => {
                  setTab(id);
                  setPersonEdit("");
                  setPlanEdit("");
                  setMembershipEdit("");
                  setMembershipMode("new");
                  setMobileMenuOpen(false);
                }}
              >
                {label}
              </button>
            ))}
          </nav>
          <div className={`min-w-0 ${tab === "management" ? "ops-management" : ""}`}>
          <header className="ops-area-header">
            <h3>{nav.find(([id]) => id === tab)?.[1] ?? "Club workspace"}</h3>
            <p>{({
              overview: "Key club activity and the next setup actions.",
              people: "People, memberships and contact records.",
              booking: "Book tables and manage upcoming places.",
              attendance: "Record presence and review attendance.",
              sessions: "Manage sessions, closures and venue access.",
              timetable: "Maintain the recurring club timetable.",
              matches: "Record, review and publish match results.",
              tournaments: "Create and run club competitions.",
              coaching: "Track player development and coaching work.",
              communications: "Prepare notices and member updates.",
              management: "Manage access, content and club settings.",
              shop: "Club products, order requests and manual payment records.",
            } as Record<string, string>)[tab]}</p>
          </header>
          {tab === "management" && (
            <>
              <h3 className="ops-management-heading ops-management-heading--access">Access and people data</h3>
              <h3 className="ops-management-heading ops-management-heading--content">Club information and content</h3>
              <h3 className="ops-management-heading ops-management-heading--policies">Policies and shared work</h3>
            </>
          )}
          {["matches", "tournaments"].includes(tab) &&
            state.events.length > 0 && (
              <label>
                Event filter
                <select
                  value={eventFilter}
                  onChange={(e) => setEventFilter(e.target.value)}
                >
                  <option value="">All events</option>
                  {eventOptions.map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          {needsApplication && tab !== "overview" && tab !== "shop" && <p className="ops-notice">Apply once before using player services. <button onClick={() => setTab("overview")}>Open club application</button></p>}
          {tab === "shop" && actor && <ClubShop key={`${club}:${actor}`} state={state} actor={actor} seller={can("shop")} enabled={featureEnabled(state, "shop")} busy={busy} upload={uploadProductPhoto} act={(type, data, expectedVersion = state.version) => act(type, data, { id: crypto.randomUUID(), type, data, expectedVersion })} />}
          {needsApplication && tab === "overview" && !featureEnabled(state, "applications") && <p role="status">Club applications are temporarily paused. Contact management; existing memberships are unchanged.</p>}
          {tab === "overview" && (state.claims ?? []).some((c) => c.status === "pending" && c.expires > now) && (() => {
            const claim = (state.claims ?? []).find((c) => c.status === "pending" && c.expires > now)!;
            return form("Claim your club record", "claim_record", [
              { key: "consent", label: "I accept the published club privacy policy", type: "checkbox", required: true },
              { key: "adult", label: "I am an adult claiming my own record", type: "checkbox", required: true },
            ], (d) => ({ ...d, claim: claim.id }));
          })()}
          {needsApplication && tab === "overview" && featureEnabled(state, "applications") && applicationsReady &&
            form("Apply to join the club", "join", [
              ...nameFields(),
              ...contactFields(),
              {
                key: "marketing",
                label: "Receive optional event invitations",
                type: "checkbox",
              },
              {
                key: "consent",
                label: "I accept the published club application/privacy policy",
                type: "checkbox",
                required: true,
              },
              {
                key: "adult",
                label:
                  "I am an adult registering myself or acting as a guardian; juniors use a guardian account",
                type: "checkbox",
                required: true,
              },
            ])}
          {needsApplication && tab === "overview" && featureEnabled(state, "applications") && !applicationsReady && (
            <p role="status" className="rounded-[10px] border border-ops-line bg-white p-4 text-ops-ink">
              Applications open soon. The club is finishing its privacy and policy setup.
            </p>
          )}
          <nav aria-label="Quick links" className="fixed inset-x-0 bottom-0 z-30 grid grid-flow-col auto-cols-fr border-t border-ops-line bg-white pb-[env(safe-area-inset-bottom,0px)] md:hidden">
            {quick.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={tab === id} className="py-2.5 text-xs font-semibold text-ops-ink aria-pressed:bg-ops-primary aria-pressed:text-on-primary" onClick={() => { setTab(id); setMobileMenuOpen(false); }}>{label}</button>
            ))}
            <button type="button" aria-expanded={mobileMenuOpen} className="py-2.5 text-xs font-semibold text-ops-ink" onClick={() => setMobileMenuOpen((open) => !open)}>More</button>
          </nav>
          <div className="h-16 md:hidden" aria-hidden="true" />
          {tab === "overview" && overview && (
            <div className="ops-overview">
              {invitationId && <article>
                <h3>Management invitation</h3>
                <p>Accept only if expected. Sign in using the invited email address. No paid membership is created.</p>
                {form("Accept management invitation", "accept_invitation", [
                  ...nameFields(state.people.find((p) => p.id === actor)),
                  { key: "adult", label: "I am an adult accepting management responsibilities", type: "checkbox" },
                  { key: "consent", label: "I accept the published club privacy policy", type: "checkbox" },
                ], (d) => ({ ...d, invitation: invitationId }))}
                <button onClick={() => setInvitationId("")}>Dismiss invitation</button>
              </article>}
              {state && family.length > 0 && (
                <section className="mb-5 rounded-[14px] border border-ops-line bg-white p-5" aria-labelledby="my-membership">
                  <h3 id="my-membership">Your membership</h3>
                  {state.memberships.filter((m) => m.status !== "cancelled" && family.some((p) => p.id === m.player)).length === 0 && (
                    <p className="text-ops-muted">Your club profile is registered. Management will review your application and assign or renew membership manually after agreeing dates and payment with you. You do not need to apply again.</p>
                  )}
                  {state.memberships
                    .filter((m) => m.status !== "cancelled" && family.some((p) => p.id === m.player))
                    .map((m) => (
                      <p key={m.id}>
                        <strong>{m.snapshot?.name ?? m.plan}</strong> · {title(m.player)} · {m.status} · {m.start} to {m.end}
                      </p>
                    ))}
                </section>
              )}
              {state.people.find((p) => p.id === actor)?.status === "pending" && <p className="ops-notice">Application submitted. You can add your child below; membership approval and dates are managed by the club.</p>}
              {!needsApplication && family.length > 0 && <section aria-label="Your family and contacts">
                {featureEnabled(state, "applications") && form("Add a junior player (your child)", "child", [
                  ...nameFields(), { key: "dateOfBirth", label: "Date of birth (required for a junior)", type: "date" },
                  { key: "consent", label: "I am the responsible guardian and accept the published club policy", type: "checkbox" },
                ])}
                {form("Update your contact profile", "profile", [
                  { key: "player", label: "Your account", options: [[actor, title(actor)]], value: actor },
                  ...nameFields(state.people.find((p) => p.id === actor)), ...contactFields(state.people.find((p) => p.id === actor)),
                  { key: "marketing", label: "Optional event invitation consent", type: "checkbox", value: state.people.find((p) => p.id === actor)?.marketing },
                ])}
                {family.map((p) => <ContactPreferences key={`${p.id}:${JSON.stringify(p.alternateContacts)}:${p.primaryContact}`} person={p} busy={busy} save={(data) => act("contacts", data)} />)}
                {featureEnabled(state, "applications") && form("Register a trial", "trial", [playerField()])}
              </section>}
              <h3>Today at a glance</h3>
              <div className="grid gap-3.5 [grid-template-columns:repeat(auto-fill,minmax(210px,1fr))]">
                {overview.items.filter((item) => item.key !== "sessions" || featureEnabled(state, "sessions") || can("events") || can("coach")).map((item) => (
                  <button
                    key={item.key}
                    className="grid content-start gap-1 rounded-[14px] border border-ops-line bg-white p-[18px] text-left shadow-[0_6px_20px_rgba(20,45,37,0.05)]"
                    onClick={() => setTab(item.tab)}
                  >
                    <strong>{item.value}</strong>
                    <span>{item.label}</span>
                    <small>{item.detail}</small>
                  </button>
                ))}
              </div>
              {overview.setup.length > 0 && (
                <article className="ops-notice mt-4.5">
                  <h3>Next setup steps</h3>
                  <ul>
                    {overview.setup.map((step) => (
                      <li key={step.key}>
                        {step.text}{" "}
                        <button onClick={() => setTab(step.tab)}>Go there</button>
                      </li>
                    ))}
                  </ul>
                </article>
              )}
              <p className="text-[13px] text-ops-muted">
                Counts reflect only the records your account may see. Choose an
                area above to make changes.
              </p>
            </div>
          )}
          {tab === "people" && (
            <section aria-label="Membership administration">
            <nav aria-label="Membership areas" className="flex flex-wrap gap-2 mb-4">
              {[["people", "Player records"], ["periods", "Membership periods"], ["types", "Membership types"], ["payments", "Payments & trials"]].map(([id, label]) => <button key={id} aria-pressed={membershipArea === id} onClick={() => setMembershipArea(id)}>{label}</button>)}
            </nav>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
              <article hidden={membershipArea !== "people"} style={membershipArea !== "people" ? { display: "none" } : undefined} className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                <h3>Club people</h3>
                <label className="my-2.5 max-w-[360px]">
                  Search people
                  <input
                    type="search"
                    value={peopleQuery}
                    onChangeCapture={() => setPeopleShown(25)}
                    onChange={(e) => setPeopleQuery(e.target.value)}
                    placeholder="Name or email"
                  />
                </label>
                {!state.people.length && (
                  <p className="ops-empty">
                    No people yet. Add a player under Membership team.
                  </p>
                )}
                {state.people.length > 0 &&
                  !state.people.some((p) =>
                    `${p.name} ${p.email}`
                      .toLowerCase()
                      .includes(peopleQuery.trim().toLowerCase()),
                  ) && <p className="ops-empty">No people match that search. Try a different name or clear the search.</p>}
                {(() => {
                  const matching = state.people.filter((p) =>
                    `${p.name} ${p.email}`
                      .toLowerCase()
                      .includes(peopleQuery.trim().toLowerCase()),
                  );
                  const shown = matching.slice(0, peopleShown);
                  return <>
                {shown
                  .map((p) => (
                  <div className="ops-row mb-0 flex flex-wrap items-center gap-2 border-b border-ops-line py-3.5" key={p.id}>
                    <div className="min-w-0 flex-[1_1_170px]">
                      <strong>{p.name}</strong>
                      <small className="block break-words text-ops-muted [overflow-wrap:anywhere]">
                        {p.ageGroup ?? (p.junior ? "Junior" : "Adult")} ·{" "}
                        {membershipAt(state, p.id, localDay(now))}
                      </small>
                      {p.status === "pending" && (
                        <small className="block font-semibold text-ops-ink">Application waiting for approval. Use Edit person to approve.</small>
                      )}
                      {!p.email && !p.junior && (() => {
                        const pending = state.claims?.find((c) => c.player === p.id && c.status === "pending" && c.expires > now);
                        if (pending) return (
                          <small className="block text-ops-muted">
                            Claim invitation sent to {pending.email}. Expires {new Date(pending.expires).toLocaleDateString("en-IE")}.{" "}
                            {can("membership") && <button disabled={busy} onClick={() => void act("revoke_claim", { claim: pending.id })}>Revoke invitation</button>}
                          </small>
                        );
                        if (p.recordEmail && can("membership")) return (
                          <small className="block text-ops-muted">
                            No login yet.{" "}
                            <button disabled={busy} onClick={() => void act("invite_claim", { player: p.id })}>Create claim link for {p.recordEmail}</button>
                          </small>
                        );
                        return null;
                      })()}
                      {p.status === "player" && !state.memberships.some((m) => m.player === p.id) && (
                        <small className="block font-semibold text-ops-ink">Approved · membership period not set up yet. Add it under Membership periods.</small>
                      )}
                      {p.email && (
                        <small className="block break-words text-ops-muted [overflow-wrap:anywhere]">
                          {p.email}
                          {p.emailVerified ? " · verified" : " · unverified"}
                        </small>
                      )}
                    </div>
                    {can("membership") && (
                      <button
                        disabled={busy}
                        onClick={() => setPersonEdit(p.id)}
                      >
                        Edit person
                      </button>
                    )}
                  </div>
                ))}
                {matching.length > shown.length && (
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <small className="text-ops-muted">Showing {shown.length} of {matching.length} people.</small>
                    <button className="btn-primary" onClick={() => setPeopleShown((n) => n + 25)}>Show 25 more</button>
                  </div>
                )}
                  </>;
                })()}
              </article>
              <article hidden={membershipArea !== "periods"} style={membershipArea !== "periods" ? { display: "none" } : { gridColumn: "1 / -1" }} className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                <h3>Membership periods</h3>
                <div className="membership-detail-layout"><section aria-label="Membership period list">
                <label>Find membership periods<input type="search" value={periodQuery} onChange={(e) => setPeriodQuery(e.target.value)} placeholder="Player, type or dates" /></label>
                {state.memberships.filter((m) => `${title(m.player)} ${m.snapshot?.name ?? "Trial"} ${m.start} ${m.end}`.toLowerCase().includes(periodQuery.trim().toLowerCase())).map((m) => (
                  <div className="ops-row mb-0 flex flex-wrap items-center gap-2 border-b border-ops-line py-3.5" key={m.id}>
                    <div className="min-w-0 flex-[1_1_170px]">
                      <strong>{title(m.player)}</strong>
                      <small className="block break-words text-ops-muted [overflow-wrap:anywhere]">
                        {m.snapshot?.name ?? "Trial"} · {m.start}–{m.end}
                      </small>
                      <small className="block break-words text-ops-muted [overflow-wrap:anywhere]">
                        {m.status} · {m.payment} · €
                        {(m.amount / 100).toFixed(2)}
                      </small>
                    </div>
                    {can("membership") && (
                      <div>
                        <button
                          disabled={busy}
                          onClick={() => {
                            setMembershipEdit(m.id);
                            setMembershipMode("correct");
                          }}
                        >
                          Correct period
                        </button>
                        <button
                          disabled={busy}
                          onClick={() => {
                            setMembershipEdit(m.id);
                            setMembershipMode("renew");
                          }}
                        >
                          Renew membership
                        </button>
                      </div>
                    )}
                  </div>
                ))}
                </section><section aria-label="Membership period editor">
                {can("membership") &&
                  form(
                    membershipMode === "correct"
                      ? "Correct membership period"
                      : membershipMode === "renew"
                        ? "Renew membership period"
                        : "Create membership period",
                    "membership",
                    [
                      {
                        ...playerField(true),
                        value: selectedMembership?.player ?? "",
                      },
                      {
                        key: "plan",
                        label: "Membership type",
                        options: state.plans
                          .filter(
                            (p) =>
                              p.active ||
                              (membershipMode === "correct" &&
                                p.id === selectedMembership?.plan),
                          )
                          .map((p) => [p.id, p.name]),
                        value:
                          membershipMode === "renew"
                            ? renewalPlan?.id
                            : selectedMembership?.plan,
                        optional:
                          membershipMode === "correct" &&
                          selectedMembership?.snapshot === null,
                      },
                      dateField(
                        "start",
                        "Start (inclusive)",
                        membershipMode === "renew"
                          ? renewalStart
                          : selectedMembership?.start,
                      ),
                      dateField(
                        "end",
                        "End (inclusive)",
                        membershipMode === "renew" && renewalPlan
                          ? new Date(
                              Date.parse(
                                addCalendarMonths(
                                  renewalStart,
                                  renewalPlan.months,
                                ),
                              ) - 86400000,
                            )
                              .toISOString()
                              .slice(0, 10)
                          : membershipMode === "correct"
                            ? selectedMembership?.end
                            : "",
                      ),
                      {
                        key: "status",
                        label: "Status",
                        options: choice(["active", "trial", "cancelled"]),
                        value:
                          membershipMode === "correct"
                            ? selectedMembership?.status
                            : "active",
                      },
                      {
                        key: "payment",
                        label: "Payment status",
                        options: choice([
                          "unpaid",
                          "partial",
                          "paid",
                          "waived",
                        ]),
                        value:
                          membershipMode === "correct"
                            ? selectedMembership?.payment
                            : "unpaid",
                      },
                      {
                        key: "amount",
                        label: "Total amount received (€)",
                        type: "number",
                        step: "0.01",
                        value:
                          membershipMode === "correct"
                            ? (selectedMembership?.amount ?? 0) / 100
                            : 0,
                      },
                      {
                        ...dateField(
                          "receivedOn",
                          "Payment received date (required when amount is above zero)",
                          membershipMode === "correct"
                            ? (selectedMembership?.receivedOn ?? "")
                            : localDay(Date.now()),
                        ),
                        optional: true,
                      },
                      {
                        key: "reference",
                        label: "Person who received the payment or other details",
                        required: true,
                        value:
                          membershipMode === "correct"
                            ? selectedMembership?.reference
                            : "",
                      },
                      {
                        key: "acknowledge",
                        label: "Queue informal email acknowledgement",
                        type: "checkbox",
                      },
                      {
                        key: "reason",
                        label: "Correction or renewal note",
                        optional: true,
                      },
                    ],
                    (d) => ({
                      ...d,
                      amount: Math.round(Number(d.amount) * 100),
                      membership:
                        membershipMode === "correct"
                          ? (selectedMembership?.id ?? "")
                          : "",
                      renewalOf:
                        membershipMode === "renew"
                          ? (selectedMembership?.id ?? "")
                          : "",
                    }),
                  )}
                {can("membership") && (
                  <>
                    <p>
                      A new period requires manually agreed start/end dates.
                      Renewal adds a separate period; correction changes the
                      selected period. Zero received amount does not require a
                      payment date.
                    </p>
                    {membershipEdit && (
                      <button
                        disabled={busy}
                        onClick={() => {
                          setMembershipEdit("");
                          setMembershipMode("new");
                        }}
                      >
                        Cancel membership editing / add new period
                      </button>
                    )}
                  </>
                )}
                </section></div>
              </article>
              {can("membership") && (
                <article hidden={membershipArea !== "people"} style={membershipArea !== "people" ? { display: "none" } : undefined} className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                  <h3>Membership team</h3>
                  {selectedPerson && <ContactPreferences key={`${selectedPerson.id}:${JSON.stringify(selectedPerson.alternateContacts)}:${selectedPerson.primaryContact}`} person={selectedPerson} busy={busy} save={(data) => act("contacts", data)} />}
                  <p>
                    This creates a club player record, not a login. Adults
                    register and verify their own account; management can link
                    verified accounts to offline history below. Juniors use a
                    guardian account.
                  </p>
                  {personEdit && (
                    <button disabled={busy} onClick={() => setPersonEdit("")}>
                      Cancel player editing / add new player
                    </button>
                  )}
                  {form(
                    "Add or edit a player",
                    "person",
                    [
                      ...nameFields(selectedPerson),
                      ...contactFields(selectedPerson, { required: selectedPerson?.junior === true }),
                      { key: "recordEmail", label: "Email address to invite them to claim this record (optional, not a login)", optional: true, value: selectedPerson?.recordEmail ?? "" },
                      {
                        key: "junior",
                        label: "Junior player",
                        type: "checkbox",
                        value: selectedPerson?.junior,
                      },
                      {
                        key: "guest",
                        label: "Guest (no membership implied)",
                        type: "checkbox",
                        value: selectedPerson?.status === "guest",
                      },
                      {
                        key: "guardians",
                        label: "Linked adult guardians (juniors only)",
                        options: opt(
                          state.people.filter(
                            (p) =>
                              !p.junior &&
                              p.status !== "left" &&
                              p.id !== selectedPerson?.id,
                          ),
                        ),
                        multiple: true,
                        value: selectedPerson?.guardians,
                        when: "junior",
                      },
                    ],
                    (d) => ({ ...d, player: selectedPerson?.id ?? "" }),
                  )}
                </article>
              )}
              {can("membership") && (
                <article hidden={membershipArea !== "types"} style={membershipArea !== "types" ? { display: "none" } : { gridColumn: "1 / -1" }} className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                  <h3>Membership catalogue</h3>
                  <div className="membership-detail-layout"><section aria-label="Membership type list">
                  {planEdit && (
                    <button disabled={busy} onClick={() => setPlanEdit("")}>
                      Cancel type editing / add new type
                    </button>
                  )}
                  {!state.plans.length && (
                    <p className="ops-empty">No membership types yet. Open the form below to add the first one.</p>
                  )}
                  {state.plans.map((p) => (
                    <div className="ops-row" key={p.id}>
                      <div>
                        <strong>{p.name}</strong>
                        <small>
                          {p.months} months · €{(p.price / 100).toFixed(2)} ·{" "}
                          {p.active ? "available" : "retired"}
                        </small>
                      </div>
                      <button disabled={busy} onClick={() => setPlanEdit(p.id)}>
                        Edit type
                      </button>
                      <button
                        onClick={() =>
                          void act("plan", {
                            ...p,
                            plan: p.id,
                            active: !p.active,
                          })
                        }
                      >
                        {p.active ? "Retire" : "Reactivate"}
                      </button>
                    </div>
                  ))}
                  </section><section aria-label="Membership type editor">
                  {form(
                    "Create or edit membership type",
                    "plan",
                    [
                      { key: "name", label: "Name", value: selectedPlan?.name },
                      {
                        key: "months",
                        label: "Duration in calendar months",
                        type: "number",
                        value: selectedPlan?.months ?? 6,
                      },
                      {
                        key: "price",
                        label: "Price (€)",
                        type: "number",
                        step: "0.01",
                        value: (selectedPlan?.price ?? 0) / 100,
                      },
                      {
                        key: "entitlement",
                        label: "Attendance entitlements",
                        value: selectedPlan?.entitlement,
                        optional: true,
                      },
                    ],
                    (d) => ({
                      ...d,
                      price: Math.round(Number(d.price) * 100),
                      plan: selectedPlan?.id ?? "",
                      active: selectedPlan?.active ?? true,
                    }),
                  )}
                  </section></div>
                </article>
              )}
            </div>
            </section>
          )}
          {tab === "attendance" && (
            <label className="mb-5.5 grid w-full min-w-0 max-w-[600px] gap-1.5">
              Session
              <select
                aria-label="Session"
                className="w-full min-w-0 max-w-full rounded-md border border-ops-line bg-white px-3 py-2 text-ops-ink"
                value={session?.id ?? ""}
                onChange={(e) => setSessionId(e.target.value)}
              >
                {sessions.map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          )}
          {tab === "attendance" && attendanceCode && (
            <p>
              Using a scanned venue code.{" "}
              <button onClick={() => setAttendanceCode("")}>
                Use direct self-declared app check-in instead
              </button>
            </p>
          )}
          {tab === "booking" && state && actor && family.length === 0 && (
            <p role="status" className="rounded-[10px] border border-ops-line bg-white p-4 text-ops-ink">
              To make table bookings, apply to join the club and wait for approval. Once approved, your name appears here and you can book open tables.
            </p>
          )}
          {tab === "booking" && (
            <BookingBoard
              state={state}
              actor={actor}
              now={now}
              busy={busy}
              act={act}
              staff={can("booking")}
              family={family}
              title={title}
              sessionId={sessionId}
              setSessionId={setSessionId}
            />
          )}
          {tab === "attendance" && (can("attendance") || family.length > 0) && (
            <>
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                  <h3>Who is here?</h3>
                  <p>
                    Confirm physical presence. Expired/no-membership visits
                    still count and create management follow-up. Direct app
                    attendance is self-declared.
                  </p>
                  {session &&
                    form(
                      "Mark attendance",
                      "checkin",
                      [
                        playerField(
                          can("attendance") ||
                            can("events") ||
                            state.events.some((e) =>
                              e.delegates.includes(actor),
                            ),
                        ),
                        {
                          key: "event",
                          label: "Tournament delegation (optional)",
                          options: eventOptions,
                          optional: true,
                        },
                        {
                          key: "present",
                          label: "This person is physically at the club",
                          type: "checkbox",
                        },
                      ],
                      (d) => ({
                        ...d,
                        session: session.id,
                        code: attendanceCode,
                      }),
                    )}
                  {session &&
                    form(
                      "Not attending (from home)",
                      "absence",
                      [playerField()],
                      (d) => ({ ...d, session: session.id }),
                    )}
                  {can("attendance") && session && (
                    <button
                      disabled={busy}
                      onClick={() =>
                        void act("issue_qr", { session: session.id })
                      }
                    >
                      Display venue QR (90 seconds)
                    </button>
                  )}
                  {qrImage && qrUntil > now && (
                    <>
                      <img
                        src={qrImage}
                        alt="Venue attendance QR; expires within 90 seconds"
                      />
                      <p>
                        Refresh after expiry. This QR is not a membership or
                        payment credential.
                      </p>
                    </>
                  )}
                </article>
                <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                  <h3>Attendance register</h3>
                  {state.attendance
                    .filter((a) => !session || a.session === session.id)
                    .map((a) => (
                      <div className="ops-row" key={a.id}>
                        <div>
                          <strong>{title(a.player)}</strong>
                          <small>
                            {a.source} · {a.membership} ·{" "}
                            {a.corrected ? "corrected / excluded" : "present"}
                          </small>
                        </div>
                        {can("attendance") && !a.corrected && (
                          <button
                            onClick={async () => {
                              const values = await ask({
                                title: "Correct mistaken check-in",
                                fields: [
                                  {
                                    key: "reason",
                                    label: "Reason for attendance correction",
                                    required: true,
                                  },
                                ],
                                confirmLabel: "Correct check-in",
                                destructive: true,
                              });
                              const reason = values?.reason;
                              if (reason)
                                void act("correct_attendance", {
                                  attendance: a.id,
                                  reason,
                                });
                            }}
                          >
                            Correct mistaken check-in
                          </button>
                        )}
                      </div>
                    ))}
                  {state.absences
                    .filter((a) => a.session === session?.id)
                    .map((a) => (
                      <p key={a.player}>
                        {title(a.player)} · Not attending (not counted)
                      </p>
                    ))}
                </article>
              </div>
              <h3>Participation report</h3>
              <label>
                Attendance chart grouping
                <select
                  value={reportPeriod}
                  onChange={(e) =>
                    setReportPeriod(
                      e.target.value as "daily" | "weekly" | "monthly",
                    )
                  }
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly (Monday start)</option>
                  <option value="monthly">Monthly</option>
                </select>
              </label>
              <div className="my-5 flex flex-wrap gap-2">
                <label>
                  From
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                  />
                </label>
                <label>
                  To
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                  />
                </label>
                {[7, 30, 90].map((days) => (
                  <button
                    key={days}
                    onClick={() => {
                      setDateFrom(localDay(now - (days - 1) * 86400000));
                      setDateTo(localDay(now));
                    }}
                  >
                    Last {days} days
                  </button>
                ))}
              </div>
              {report && (
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                    <h4>
                      {report.total} visits · {report.unique} players
                    </h4>
                    {report[reportPeriod].map(([date, count]) => (
                      <p className="flex items-center gap-2.5 text-xs" key={date}>
                        <span>{date}</span>
                        <meter
                          min={0}
                          max={Math.max(
                            ...report[reportPeriod].map((x) => x[1]),
                            1,
                          )}
                          value={count}
                        />
                        <strong>{count}</strong>
                      </p>
                    ))}
                  </article>
                  <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                    <h4>Membership at check-in</h4>
                    {report.segments.map(([kind, count]) => (
                      <p key={kind}>
                        {kind}: {count}
                      </p>
                    ))}
                    <h4>Top attendees in this view</h4>
                    {report.top.slice(0, 10).map(([id, count]) => (
                      <p key={id}>
                        {title(id)}: {count}
                      </p>
                    ))}
                    <button
                      onClick={() =>
                        exportJson(report, "attendance-report.json")
                      }
                    >
                      Export report
                    </button>
                  </article>
                </div>
              )}
            </>
          )}
          {tab === "sessions" && !featureEnabled(state, "sessions") && !can("events") && !can("coach") && <p role="status">The member Sessions &amp; hall section is temporarily unavailable. Table bookings and existing attendance have separate controls.</p>}
          {tab === "sessions" && !can("events") && state && featureEnabled(state, "sessions") && (
            <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
              <h3>Sessions and hall</h3>
              <p className="text-sm text-ops-muted">Upcoming sessions. Closed dates are shown as closed. Book a table in Table bookings.</p>
              <ul className="mt-3 grid gap-2">
                {state.sessions.filter((x) => !x.cancelled && x.end > now).slice(0, 20).map((x) => (
                  <li key={x.id} className="border-t border-ops-line pt-2">
                    <strong>{new Date(x.start).toLocaleString("en-IE", { timeZone: "Europe/Dublin", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</strong> · {x.label}
                  </li>
                ))}
              </ul>
              {state.closures.filter((c) => c.active && c.end > now).length > 0 && (
                <>
                  <h3 className="mt-5">Closed</h3>
                  <ul className="mt-2 grid gap-2">
                    {state.closures.filter((c) => c.active && c.end > now).map((c) => (
                      <li key={c.id}>{new Date(c.start).toLocaleDateString("en-IE", { timeZone: "Europe/Dublin", day: "numeric", month: "short" })} to {new Date(c.end).toLocaleDateString("en-IE", { timeZone: "Europe/Dublin", day: "numeric", month: "short", year: "numeric" })} · {c.reason}</li>
                    ))}
                  </ul>
                </>
              )}
            </article>
          )}
          {tab === "sessions" && (featureEnabled(state, "sessions") || can("events") || can("coach")) && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                <h3>Public holidays and closures</h3>
                {closureWarnings(state, now).map((w) => (
                  <p className="ops-notice" key={w}>{w}</p>
                ))}
                <label>
                  Year
                  <select value={holidayYear} onChange={(e) => setHolidayYear(Number(e.target.value))}>
                    {!HOLIDAY_YEARS.includes(holidayYear) && <option value={holidayYear}>{holidayYear} — reference dates unavailable</option>}
                    {HOLIDAY_YEARS.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </label>
                <button disabled={busy || !HOLIDAY_YEARS.includes(holidayYear)} onClick={() => void act("import_holidays", { year: holidayYear })}>
                  Import {holidayYear} Irish public holidays
                </button>
                <p className="ops-hint">Holidays come from the open-source Nager.Date list. Holidays are closed by default. Choose Open for an approved exception.</p>
                <ul>
                  {(state.publicHolidays ?? [])
                    .filter((h) => h.date.startsWith(String(holidayYear)))
                    .map((h) => (
                      <li key={h.date}>
                        {h.date} · {h.name} · <strong>{h.decision}</strong>{" "}
                        <button disabled={busy} onClick={() => void act("decide_holiday", { date: h.date, decision: "closed" })}>Close</button>{" "}
                        <button disabled={busy} onClick={() => void act("decide_holiday", { date: h.date, decision: "open" })}>Open</button>
                      </li>
                    ))}
                </ul>
                <p className="ops-hint">For a closure over several days, such as 23 December to 3 January, use the hall closure form on this tab.</p>
              </article>
              <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                <h3>Sessions and hall</h3>
                {state.sessions.map((s) => (
                  <div className="ops-row" key={s.id}>
                    <div>
                      <strong>{s.label}</strong>
                      <small>
                        {s.date} · {s.tables} tables · {s.capacity} places ·{" "}
                        {s.cancelled ? "cancelled" : "scheduled"}
                      </small>
                    </div>
                    {can("events") && !s.cancelled && (
                      <button
                        className="btn-danger"
                        onClick={async () => {
                          const values = await ask({
                            title: "Cancel session / close hall",
                            fields: [
                              {
                                key: "reason",
                                label: "Reason for cancellation / hall closure",
                                required: true,
                              },
                            ],
                            confirmLabel: "Cancel session",
                            cancelLabel: "Keep session",
                            destructive: true,
                          });
                          const reason = values?.reason;
                          if (reason)
                            void act("cancel_session", {
                              session: s.id,
                              reason,
                            });
                        }}
                      >
                        Cancel / close hall
                      </button>
                    )}
                  </div>
                ))}
              </article>
              {can("events") && (
                <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                  {form(
                    "Publish sessions or camp",
                    "programme",
                    [
                      { key: "name", label: "Programme / session name" },
                      {
                        key: "start",
                        label: "First start (Ireland local time)",
                        type: "datetime-local",
                      },
                      {
                        key: "end",
                        label: "First end (Ireland local time)",
                        type: "datetime-local",
                      },
                      {
                        key: "copies",
                        label: "Number of occurrences (1–60)",
                        type: "number",
                        value: 1,
                      },
                      {
                        key: "spacing",
                        label:
                          "Days between sessions (1 for camp, 7 for weekly)",
                        type: "number",
                        value: 7,
                      },
                      {
                        key: "tables",
                        label: "Number of tables",
                        type: "number",
                        value: 3,
                      },
                      {
                        key: "tableIds",
                        label: "Specific table IDs (optional, e.g. 1,2,3)",
                        optional: true,
                      },
                      {
                        key: "capacity",
                        label: "Session capacity",
                        type: "number",
                        value: 12,
                      },
                    ],
                    (d) => {
                      const count = Number(d.copies),
                        spacing = Number(d.spacing);
                      if (
                        count < 1 ||
                        count > 60 ||
                        spacing < 1 ||
                        spacing > 365
                      )
                        return { occurrences: [] };
                      const shift = (value: string, days: number) =>
                        new Date(
                          Date.parse(value.slice(0, 10)) + days * 86400000,
                        )
                          .toISOString()
                          .slice(0, 10) + value.slice(10);
                      return {
                        occurrences: Array.from({ length: count }, (_, i) => ({
                          ...d,
                          tableIds: String(d.tableIds).trim()
                            ? String(d.tableIds).split(",").map(Number)
                            : [],
                          start: inDublin(shift(String(d.start), i * spacing)),
                          end: inDublin(shift(String(d.end), i * spacing)),
                        })),
                      };
                    },
                  )}
                </article>
              )}
            </div>
          )}
          {tab === "tournaments" && (
            <>
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                  <h3>Competitions and events</h3>
                  {state.events
                    .filter((e) => !eventFilter || e.id === eventFilter)
                    .map((e) => (
                      <div className="border-b border-ops-line py-4" key={e.id}>
                        <h4>{e.name}</h4>
                        <p>
                          {e.date} · {e.external ? "External" : e.format} ·{" "}
                          {e.state}
                        </p>
                        {(can("events") ||
                          can("coach") ||
                          e.delegates.includes(actor)) && (
                          <div className="my-5 flex flex-wrap gap-2">
                            {[
                              "published",
                              "in_progress",
                              "completed",
                              "cancelled",
                            ].map((next) => (
                              <button
                                key={next}
                                onClick={async () => {
                                  const values =
                                    next === "completed" || next === "cancelled"
                                      ? await ask({
                                          title: `Mark tournament ${next}`,
                                          fields: [
                                            {
                                              key: "reason",
                                              label:
                                                "Reason (required if matches are unresolved)",
                                            },
                                          ],
                                          confirmLabel: `Mark ${next}`,
                                          destructive: next === "cancelled",
                                        })
                                      : null;
                                  const reason = values?.reason ?? "";
                                  const present =
                                    next === "in_progress"
                                      ? await confirmAction({
                                          title: "Start tournament",
                                          message:
                                            "Confirm all selected participants are physically here. Missing check-ins will be recorded.",
                                          confirmLabel: "Start tournament",
                                        })
                                      : false;
                                  void act("event_state", {
                                    event: e.id,
                                    state: next,
                                    reason,
                                    present,
                                  });
                                }}
                              >
                                {next.replaceAll("_", " ")}
                              </button>
                            ))}
                          </div>
                        )}
                        {can("events") &&
                          form(
                            `Delegates for ${e.name}`,
                            "delegate",
                            [
                              {
                                key: "players",
                                label: "Nominated player organizers",
                                options: opt(
                                  state.people.filter(
                                    (p) => p.status === "player",
                                  ),
                                ),
                                multiple: true,
                                value: e.delegates,
                              },
                            ],
                            (d) => ({ ...d, event: e.id }),
                          )}
                        {!e.external && e.format === "round_robin" && (
                          <div className="max-w-full overflow-x-auto"><table>
                            <thead>
                              <tr>
                                <th>Team</th>
                                <th>P</th>
                                <th>W</th>
                                <th>Pts</th>
                                <th>Game diff</th>
                              </tr>
                            </thead>
                            <tbody>
                              {standings(state, e).map((r) => (
                                <tr key={r.team.join()}>
                                  <td>{r.team.map(title).join(" / ")}</td>
                                  <td>{r.played}</td>
                                  <td>{r.won}</td>
                                  <td>{r.points}</td>
                                  <td>{r.games}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table></div>
                        )}
                        <p>
                          Only confirmed/auto-approved completed results affect
                          standings. Configured tie-break order:{" "}
                          {e.tieBreaks?.join(" → ") ??
                            "game_difference → point_difference"}
                          . Exact remaining ties use a stable display order; no
                          additional win is assigned.
                        </p>
                      </div>
                    ))}
                </article>
                {can("events") && (
                  <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                    {form(
                      "Create tournament or external event",
                      "event",
                      [
                        { key: "name", label: "Event name" },
                        dateField("date", "Event date"),
                        {
                          key: "external",
                          label:
                            "External event (no local fixtures/check-in required)",
                          type: "checkbox",
                        },
                        {
                          key: "session",
                          label: "Internal session",
                          options: sessions,
                          optional: true,
                          value:
                            state.sessions.find(
                              (x) =>
                                x.start <= now && x.end > now && !x.cancelled,
                            )?.id ?? "",
                        },
                        {
                          key: "format",
                          label: "Format",
                          options: choice([
                            "round_robin",
                            "single_elimination",
                          ]),
                          value: "round_robin",
                        },
                        {
                          key: "mode",
                          label: "Teams",
                          options: choice(["singles", "doubles"]),
                          value: "singles",
                        },
                        {
                          key: "players",
                          label:
                            "Players (doubles pairs follow the roster order shown)",
                          options: playerOptions,
                          multiple: true,
                          value: [
                            ...new Set(
                              state.attendance
                                .filter(
                                  (a) =>
                                    !a.corrected &&
                                    localDay(Date.parse(a.at)) ===
                                      localDay(now),
                                )
                                .map((a) => a.player),
                            ),
                          ],
                          optional: true,
                        },
                        {
                          key: "present",
                          label:
                            "Ad hoc: selected participants are physically here — also check them in",
                          type: "checkbox",
                        },
                        {
                          key: "bestOf",
                          label: "Best of",
                          type: "number",
                          value: 5,
                        },
                        {
                          key: "winPoints",
                          label: "League points for a win",
                          type: "number",
                          value: 2,
                        },
                        {
                          key: "lossPoints",
                          label: "League points for a loss",
                          type: "number",
                          value: 1,
                        },
                        {
                          key: "tieBreaks",
                          label:
                            "Tie-break order (comma-separated: game_difference, point_difference, head_to_head)",
                          value: "game_difference,point_difference",
                        },
                        {
                          key: "source",
                          label: "Official HTTPS source (optional)",
                          optional: true,
                        },
                      ],
                      (d) => {
                        const players = d.players as string[];
                        const width = d.mode === "doubles" ? 2 : 1;
                        return {
                          ...d,
                          teams: Array.from(
                            { length: Math.ceil(players.length / width) },
                            (_, i) =>
                              players.slice(i * width, i * width + width),
                          ),
                        };
                      },
                    )}
                  </article>
                )}
              </div>
              <p>
                Pick checked-in participants from the Attendance register.
                Delegated organizers can mark physically present participants
                through the match/session workflow; no membership permission is
                implied.
              </p>
            </>
          )}
          {tab === "matches" && (
            <>
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                  {form(
                    "Start or log a match",
                    "match",
                    [
                      {
                        key: "event",
                        label: "Tournament/event",
                        options: eventOptions,
                        optional: true,
                        value: eventFilter,
                      },
                      {
                        key: "session",
                        label: "Club session (optional for external event)",
                        options: sessions,
                        optional: true,
                      },
                      {
                        key: "draftEvent",
                        label: "Your unlisted external event proposal",
                        options: state.eventDrafts
                          .filter((e) => e.author === actor && !e.linkedEvent)
                          .map((e) => [e.id, e.name]),
                        optional: true,
                      },
                      {
                        key: "date",
                        label: "Played on (optional; otherwise event date)",
                        type: "date",
                        optional: true,
                      },
                      {
                        key: "allowDuplicate",
                        label: "This is a separate repeat match",
                        type: "checkbox",
                      },
                      {
                        key: "duplicateReason",
                        label: "Reason for separate repeat match",
                        optional: true,
                      },
                      {
                        key: "one",
                        label:
                          "Side one (one singles player or two doubles players)",
                        options: playerOptions,
                        multiple: true,
                      },
                      {
                        key: "two",
                        label: "Side two",
                        options: playerOptions,
                        multiple: true,
                      },
                      {
                        key: "bestOf",
                        label: "Best of 1/3/5/7",
                        type: "number",
                        value: 5,
                      },
                      {
                        key: "table",
                        label: "Table number (optional)",
                        optional: true,
                      },
                    ],
                    (d) => ({ ...d, sides: [d.one, d.two] }),
                  )}
                </article>
              </div>
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {state.matches
                  .filter((m) => !eventFilter || m.event === eventFilter)
                  .map((m) => (
                    <article key={m.id}>
                      <h3>
                        {m.sides
                          .map(
                            (team) =>
                              team.map(title).join(" / ") ||
                              "Awaiting qualifier",
                          )
                          .join(" vs ")}
                      </h3>
                      <p>
                        {state.events.find((e) => e.id === m.event)?.name ??
                          "Club match"}{" "}
                        · Round {m.round} · {m.status.replaceAll("_", " ")}
                      </p>
                      <p>
                        {m.games.map((g) => g.join("–")).join(", ")}
                        {m.aggregate && ` · Aggregate ${m.aggregate.join("–")}`}
                      </p>
                      {m.reason && <p>Result review note: {m.reason}</p>}
                      {m.status === "awaiting_review" && (
                        <p>
                          Review by{" "}
                          {new Date(m.deadline).toLocaleString("en-IE", {
                            timeZone: "Europe/Dublin",
                          })}
                        </p>
                      )}
                      {(can("coach") ||
                        m.sides
                          .flat()
                          .some((p) => represents(state, actor, p)) ||
                        state.events
                          .find((e) => e.id === m.event)
                          ?.delegates.includes(actor)) &&
                        form(
                          `Score match ${m.id}`,
                          "score",
                          [
                            {
                              key: "games",
                              label:
                                "Game scores: 11-7, 9-11, 12-10 (drafts may be partial)",
                              optional: true,
                              value: m.games.map((g) => g.join("-")).join(", "),
                            },
                            {
                              key: "aggregate",
                              label: "External aggregate only: 3-1 (optional)",
                              optional: true,
                              value: m.aggregate?.join("-") ?? "",
                            },
                            {
                              key: "draft",
                              label: "Save draft / pause",
                              type: "checkbox",
                            },
                            {
                              key: "reason",
                              label:
                                "Coach correction reason (required for confirmed results)",
                              optional: true,
                            },
                            {
                              key: "incomplete",
                              label:
                                "Incomplete / retired (excluded from results statistics)",
                              type: "checkbox",
                            },
                          ],
                          (d) => ({
                            ...d,
                            match: m.id,
                            games: String(d.games).trim()
                              ? String(d.games)
                                  .split(",")
                                  .map((g) => g.trim().split("-").map(Number))
                              : [],
                            aggregate: String(d.aggregate).trim()
                              ? String(d.aggregate).split("-").map(Number)
                              : null,
                          }),
                        )}
                      {(can("coach") ||
                        m.reviewEligible.some((p) =>
                          represents(state, actor, p),
                        )) && (
                        <div className="my-5 flex flex-wrap gap-2">
                          <button
                            className="btn-primary"
                            onClick={async () => {
                              const values = can("coach")
                                ? await ask({
                                    title: "Approve result",
                                    fields: [
                                      {
                                        key: "reason",
                                        label: "Coach resolution reason",
                                      },
                                    ],
                                    confirmLabel: "Approve result",
                                  })
                                : null;
                              const reason = values?.reason ?? "";
                              void act("review", {
                                match: m.id,
                                approve: true,
                                reason,
                              });
                            }}
                          >
                            Approve result
                          </button>
                          <button
                            onClick={async () => {
                              const values = await ask({
                                title: "Request result edit",
                                fields: [
                                  {
                                    key: "reason",
                                    label: "What needs changing?",
                                    required: true,
                                    multiline: true,
                                  },
                                ],
                                confirmLabel: "Request edit",
                              });
                              const reason = values?.reason;
                              if (reason)
                                void act("review", {
                                  match: m.id,
                                  approve: false,
                                  reason,
                                });
                            }}
                          >
                            Request edit
                          </button>
                        </div>
                      )}
                      {family
                        .filter((p) => m.sides.flat().includes(p.id))
                        .map((p) => {
                          const r = state.reflections.find(
                            (r) => r.match === m.id && r.player === p.id,
                          );
                          return (
                            <div key={p.id}>
                              {form(
                                `Private reflection · ${p.name}`,
                                "reflection",
                                [
                                  {
                                    key: "good",
                                    label: "Worked well",
                                    options: state.tags
                                      .filter(
                                        (t) =>
                                          t.active || r?.good.includes(t.id),
                                      )
                                      .map((t) => [t.id, t.label]),
                                    multiple: true,
                                    optional: true,
                                    value: r?.good,
                                  },
                                  {
                                    key: "improve",
                                    label: "Needs work",
                                    options: state.tags
                                      .filter(
                                        (t) =>
                                          t.active || r?.improve.includes(t.id),
                                      )
                                      .map((t) => [t.id, t.label]),
                                    multiple: true,
                                    optional: true,
                                    value: r?.improve,
                                  },
                                  {
                                    key: "note",
                                    label:
                                      "Personal observation (up to 2000 characters)",
                                    type: "textarea",
                                    optional: true,
                                    value: r?.note,
                                  },
                                ],
                                (d) => ({ ...d, player: p.id, match: m.id }),
                              )}
                              {r && (
                                <button
                                  className="btn-danger"
                                  onClick={() =>
                                    void act("reflection", {
                                      player: p.id,
                                      match: m.id,
                                      good: [],
                                      improve: [],
                                      note: "",
                                      remove: true,
                                    })
                                  }
                                >
                                  Remove reflection
                                </button>
                              )}
                            </div>
                          );
                        })}
                    </article>
                  ))}
              </div>
            </>
          )}
          {tab === "coaching" && (
            <>
              <p>
                Player observations are self-reported. They are not diagnoses,
                ratings or coach assessments.
              </p>
              {can("coach") && summary && (
                <>
                  <div className="my-5 flex flex-wrap gap-2">
                    <label>
                      Event
                      <select
                        value={eventFilter}
                        onChange={(e) => setEventFilter(e.target.value)}
                      >
                        <option value="">All events</option>
                        {eventOptions.map(([id, name]) => (
                          <option key={id} value={id}>
                            {name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      From
                      <input
                        type="date"
                        value={dateFrom}
                        onChange={(e) => setDateFrom(e.target.value)}
                      />
                    </label>
                    <label>
                      To
                      <input
                        type="date"
                        value={dateTo}
                        onChange={(e) => setDateTo(e.target.value)}
                      />
                    </label>
                  </div>
                  <h3>
                    {summary.reportingPlayers} reporting players ·{" "}
                    {summary.reflections} match reflections
                  </h3>
                  <div className="max-w-full overflow-x-auto"><table>
                    <thead>
                      <tr>
                        <th>Observation</th>
                        <th>Worked well reports</th>
                        <th>Needs work reports</th>
                        <th>Players needing work</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.tags.map((t) => (
                        <tr key={t.id}>
                          <td>{t.label}</td>
                          <td>{t.good}</td>
                          <td>{t.improve}</td>
                          <td>
                            {t.improvePlayers}/{summary.reportingPlayers}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table></div>
                  <details>
                    <summary>
                      Permitted contributing observations (including incomplete
                      matches)
                    </summary>
                    {summary.contributions.map((r) => (
                      <p key={r.id}>
                        {title(r.player)} · {r.note} · Needs work:{" "}
                        {r.improve.join(", ")}
                      </p>
                    ))}
                  </details>
                </>
              )}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {can("coach") && (
                  <>
                    <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                      {form("Private coach working note", "note", [
                        playerField(true),
                        {
                          key: "body",
                          label: "Private note",
                          type: "textarea",
                        },
                      ])}
                      {state.notes.map((n) => (
                        <p key={n.id}>
                          <strong>{title(n.player)}</strong>: {n.body}
                        </p>
                      ))}
                    </article>
                    <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                      {form("Propose development summary", "assessment", [
                        playerField(true),
                        {
                          key: "strengths",
                          label: "Strengths",
                          type: "textarea",
                        },
                        {
                          key: "improvements",
                          label: "Improvement areas",
                          type: "textarea",
                        },
                        {
                          key: "goals",
                          label: "Future goals",
                          type: "textarea",
                        },
                      ])}
                      {form("Add coaching tag", "tag", [
                        { key: "name", label: "Tag label" },
                      ])}
                      {state.tags.map((t) => (
                        <button
                          key={t.id}
                          onClick={() =>
                            void act("tag", { tag: t.id, active: !t.active })
                          }
                        >
                          {t.label}: {t.active ? "retire" : "reactivate"}
                        </button>
                      ))}
                    </article>
                  </>
                )}
                {state.assessments.map((a) => (
                  <article key={a.id}>
                    <h3>
                      {title(a.player)} ·{" "}
                      {a.published
                        ? "Published"
                        : "Awaiting two-person sign-off"}
                    </h3>
                    <p>Strengths: {a.strengths}</p>
                    <p>Needs work: {a.improvements}</p>
                    <p>Goals: {a.goals}</p>
                    <p>
                      Player/guardian: {a.family ? "signed" : "pending"} ·
                      Coach: {a.coach ? "signed" : "pending"}
                    </p>
                    {represents(state, actor, a.player) && (
                      <button
                        onClick={() =>
                          void act("signoff", {
                            assessment: a.id,
                            side: "family",
                          })
                        }
                      >
                        Player / guardian sign-off
                      </button>
                    )}
                    {can("coach") && (
                      <button
                        onClick={() =>
                          void act("signoff", {
                            assessment: a.id,
                            side: "coach",
                          })
                        }
                      >
                        Coach sign-off
                      </button>
                    )}
                  </article>
                ))}
              </div>
            </>
          )}
          {tab === "communications" && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                <h3>Your notifications</h3>
                {state.notices.map((n) => (
                  <div className="ops-row" key={n.id}>
                    <div>
                      <strong>{n.subject}</strong>
                      <small>
                        {n.kind} · email:{" "}
                        {liveMode
                          ? n.email
                          : `${n.email} (delivery disabled in synthetic mode)`}
                      </small>
                    </div>
                  </div>
                ))}
              </article>
              {can("communications") && (
                <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                  {form("Invite subscribed adults to an event", "invite", [
                    {
                      key: "event",
                      label: "Published event",
                      options: eventOptions,
                    },
                  ])}
                  <button onClick={() => void act("jobs", {})}>
                    Process due reminders and result reviews
                  </button>
                  <p>
                    Processing queues notices; email sending requires the
                    configured server worker. No email is marked sent by this
                    button.
                  </p>
                </article>
              )}
            </div>
          )}
          {tab === "people" && membershipArea === "people" && can("membership") && (
            <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
              {form(
                "Link offline history to a verified account",
                "claim_profile",
                [
                  {
                    key: "source",
                    label: "Unclaimed offline profile",
                    options: opt(
                      state.people.filter(
                        (p) =>
                          !p.emailVerified &&
                          !p.accountLinked &&
                          p.id !== state.owner &&
                          !state.grants[p.id]?.length,
                      ),
                    ),
                  },
                  {
                    key: "target",
                    label: "Verified account",
                    options: opt(
                      state.people.filter(
                        (p) => p.emailVerified || p.accountLinked,
                      ),
                    ),
                  },
                  {
                    key: "reason",
                    label: "Identity verification / linking reason",
                  },
                ],
              )}
              {form("Record departure or reject an application", "leave", [
                playerField(true),
                { key: "reason", label: "Reason" },
              ])}
            </article>
          )}
          {tab === "booking" && can("booking") && (
            <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
              <h3>Staff tools: reschedule</h3>
              <RescheduleBookingForm
                state={state}
                now={now}
                busy={busy}
                title={title}
                act={act}
              />
              <p>
                The original place is retained if the new allocation cannot be
                acquired.
              </p>
            </article>
          )}
          {tab === "management" && (
            <article className="ops-management-card--access min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
              <h3>Personal-data requests</h3>
              {form(
                "Request a correction, export or deletion review",
                "data_request",
                [
                  playerField(can("privacy")),
                  {
                    key: "reason",
                    label:
                      "Request details (management will verify identity and retention obligations)",
                    type: "textarea",
                  },
                ],
              )}
              {family.map((p) => (
                <button
                  key={p.id}
                  onClick={() =>
                    void exportPerson(club, actor, p.id)
                      .then((value) =>
                        exportJson(value, "personal-club-data.json"),
                      )
                      .catch((e) => setMessage(e.message))
                  }
                >
                  Export {p.name}’s personal records
                </button>
              ))}
              {can("privacy") && (
                <label>
                  Export a verified request subject
                  <select
                    aria-label="Export subject"
                    value=""
                    onChange={(e) => {
                      const id = e.target.value;
                      if (id)
                        void exportPerson(club, actor, id)
                          .then((value) =>
                            exportJson(
                              value,
                              "reviewed-personal-club-data.json",
                            ),
                          )
                          .catch((e) => setMessage(e.message));
                    }}
                  >
                    <option value="">Choose verified request subject…</option>
                    {playerOptions.map(([id, name]) => (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <p>
                Restricted coach records require a separate human review. Export
                access does not grant general coaching permissions.
              </p>
            </article>
          )}
          {tab === "management" && state.work.length > 0 && (
            <article className="ops-management-card--policies min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
              {form("Assign or comment on shared work", "work", [
                {
                  key: "work",
                  label: "Work item",
                  options: state.work.map((w) => [w.id, w.title]),
                },
                {
                  key: "assignee",
                  label:
                    "Assignee (must have the required permission; blank releases)",
                  options: opt(state.people.filter((p) => !p.junior)),
                  optional: true,
                },
                {
                  key: "state",
                  label: "Work status",
                  options: choice(["open", "claimed", "resolved"]),
                  value: "open",
                },
                {
                  key: "comment",
                  label: "Comment / resolution",
                  type: "textarea",
                  optional: true,
                },
              ])}
            </article>
          )}
          {tab === "communications" && (
            <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
              {form("Event email subscription", "subscribe", [
                ...nameFields(state.people.find((p) => p.id === actor)),
                {
                  key: "marketing",
                  label:
                    "Receive optional club event emails (uncheck to unsubscribe)",
                  type: "checkbox",
                  value: state.people.find((p) => p.id === actor)?.marketing,
                },
                {
                  key: "consent",
                  label:
                    "I am an adult and consent to these optional event emails",
                  type: "checkbox",
                },
              ])}
            </article>
          )}
          {tab === "matches" && (
            <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
              <h3>Personal result statistics</h3>
              {family.map((p) => {
                const stats = matchStatistics(
                  state,
                  p.id,
                  eventFilter,
                  dateFrom,
                  dateTo,
                );
                return (
                  <p key={p.id}>
                    <strong>{p.name}</strong> · Reviewed/auto-approved:{" "}
                    {stats.reviewed.played} played, {stats.reviewed.won} won,{" "}
                    {stats.reviewed.lost} lost. External player-reported:{" "}
                    {stats.reported.played} played, {stats.reported.won} won,{" "}
                    {stats.reported.lost} lost. Awaiting/draft/disputed:{" "}
                    {stats.pending}. Incomplete: {stats.incomplete} (excluded).
                  </p>
                );
              })}
              <p>
                Statistics use the selected event and current reporting date
                range. Reported results are not official ratings.
              </p>
            </article>
          )}
          {tab === "management" && can("content") && (
            <article className="ops-management-card--content min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
              <h3>Published content and drafts</h3>
              {state.pages.length === 0 && (
                <p className="ops-empty">
                  No published content or drafts yet. Use “Publish club content
                  / event news” to add one.
                </p>
              )}
              {state.pages.map((p) => (
                <div className="ops-row" key={p.id}>
                  <p>
                    {p.title} · {p.published ? "published" : "draft"}
                  </p>
                  <button
                    onClick={async () => {
                      const values = await ask({
                        title: "Edit published content",
                        fields: [
                          {
                            key: "title",
                            label: "Updated title",
                            initial: p.title,
                            required: true,
                          },
                          {
                            key: "body",
                            label: "Updated plain-text content",
                            initial: p.body,
                            multiline: true,
                            required: true,
                          },
                        ],
                        confirmLabel: "Save content",
                      });
                      const title = values?.title,
                        body = values?.body;
                      if (title && body)
                        void act("page", { ...p, page: p.id, title, body });
                    }}
                  >
                    Edit content
                  </button>
                  <button
                    onClick={() =>
                      void act("page", {
                        ...p,
                        page: p.id,
                        published: !p.published,
                      })
                    }
                  >
                    {p.published ? "Unpublish" : "Publish"}
                  </button>
                </div>
              ))}
            </article>
          )}
          {tab === "attendance" && report && (
            <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
              <h3>Visits against published session capacity</h3>
              {report.utilization.map((s) => (
                <p key={s.id}>
                  {s.title}: {s.visits} visits / {s.capacity} published places.
                  Visits measure attendance, not simultaneous occupancy.
                </p>
              ))}
            </article>
          )}
          {tab === "management" && can("attendance") && (
            <article className="ops-management-card--policies min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
              {form("Attendance digest policy", "digest_settings", [
                {
                  key: "enabled",
                  label: "Enable optional daily attendance digest",
                  type: "checkbox",
                  value: state.settings.dailyDigest,
                },
                {
                  key: "time",
                  label: "Ireland local delivery time",
                  type: "time",
                  value: state.settings.digestTime ?? "23:00",
                },
              ])}
              <p>
                Default expiry summaries are separate. The attendance digest is
                off unless enabled.
              </p>
            </article>
          )}
          {tab === "coaching" && can("coach") && (
            <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
              <label>
                Players / training group selection (leave empty for all
                reporting players)
                <select
                  multiple
                  value={coachingPlayers}
                  onChange={(e) =>
                    setCoachingPlayers(
                      [...e.target.selectedOptions].map((o) => o.value),
                    )
                  }
                >
                  {playerOptions.map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <button onClick={() => setCoachingPlayers([])}>
                All permitted players
              </button>
              {state.events
                .filter((e) => !eventFilter || e.id === eventFilter)
                .flatMap((e) =>
                  e.teams.map((team, i) => (
                    <button
                      key={`${e.id}:${i}`}
                      onClick={() => setCoachingPlayers(team)}
                    >
                      {e.name} · team {i + 1}
                    </button>
                  )),
                )}
              <p>
                The summary and contributing observations above use this
                selected group. Group membership is a view filter, not an
                automatic skill assessment.
              </p>
            </article>
          )}
          {tab === "management" && can("access") && (
            <article className="ops-management-card--content min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
              {form("Approved club website", "website", [
                {
                  key: "url",
                  label: "HTTPS club website URL",
                  value: state.website ?? "",
                },
                {
                  key: "verified",
                  label: "I have verified this is the approved club website",
                  type: "checkbox",
                },
                { key: "reason", label: "Verification/change evidence" },
              ])}
            </article>
          )}
          {tab === "people" && membershipArea === "payments" && can("membership") && (
            <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
              <h3>Manual payments and trial extensions</h3>
              {form(
                "Record an additional external payment",
                "payment",
                [
                  {
                    key: "membership",
                    label: "Membership period",
                    options: state.memberships.map((m) => [
                      m.id,
                      `${title(m.player)} · ${m.start}–${m.end}`,
                    ]),
                  },
                  {
                    key: "amount",
                    label: "Payment received (€)",
                    type: "number",
                    step: "0.01",
                    value: 0,
                  },
                  dateField("date", "Date received"),
                  {
                    key: "method",
                    label: "Method (cash/transfer; no bank credentials)",
                    optional: true,
                  },
                  {
                    key: "reference",
                    label: "Reference or correction note",
                    optional: true,
                  },
                  {
                    key: "status",
                    label: "Updated overall payment status",
                    options: choice(["unpaid", "partial", "paid", "waived"]),
                    value: "partial",
                  },
                  {
                    key: "acknowledge",
                    label: "Queue informal acknowledgement",
                    type: "checkbox",
                  },
                ],
                (d) => ({ ...d, amount: Math.round(Number(d.amount) * 100) }),
              )}
              {state.payments.map((p) => (
                <div className="ops-row" key={p.id}>
                  <p>
                    €{(p.amount / 100).toFixed(2)} · {p.date} · {p.method} ·{" "}
                    {p.reference}
                  </p>
                  <button
                    onClick={async () => {
                      const values = await ask({
                        title: "Correct payment",
                        fields: [
                          {
                            key: "amount",
                            label: "Correct received amount in euro",
                            initial: (p.amount / 100).toFixed(2),
                            type: "number",
                          },
                          {
                            key: "reason",
                            label: "Correction reason",
                            required: true,
                          },
                        ],
                        confirmLabel: "Correct payment",
                      });
                      const amount = values?.amount,
                        reason = values?.reason;
                      if (amount !== undefined && reason)
                        void act("payment", {
                          membership: p.membership,
                          paymentId: p.id,
                          amount: Math.round(Number(amount) * 100),
                          date: p.date,
                          method: p.method,
                          reference: reason,
                          status: state.memberships.find(
                            (m) => m.id === p.membership,
                          )?.payment,
                          acknowledge: false,
                        });
                    }}
                  >
                    Correct payment
                  </button>
                </div>
              ))}
              {form("Extend a trial", "extend_trial", [
                {
                  key: "membership",
                  label: "Trial period",
                  options: state.memberships
                    .filter((m) => m.status === "trial")
                    .map((m) => [m.id, `${title(m.player)} · ends ${m.end}`]),
                },
                dateField("end", "New inclusive end date"),
                { key: "reason", label: "Extension reason" },
              ])}
              <details>
                <summary>Membership change history</summary>
                {state.audit
                  .filter((a) =>
                    ["membership", "payment", "extend_trial"].includes(
                      a.action,
                    ),
                  )
                  .slice(-30)
                  .reverse()
                  .map((a) => (
                    <p key={a.id}>
                      {a.at} · {title(a.actor)} ·{" "}
                      {a.action.replaceAll("_", " ")}
                    </p>
                  ))}
              </details>
            </article>
          )}
          {tab === "timetable" && (can("events") || can("coach")) && state && (() => {
            const tt = state.timetable ?? defaultTimetable();
            const weeklyOptions: [string, string][] = tt.weekly.map((w) => [w.id, `${DAY_NAMES[w.day]} ${w.start}–${w.end} · ${w.title}${w.active ? "" : " (removed)"}`]);
            const reviewSessions = state.sessions.filter(
              (x) => x.changedAt && !x.reviewedAt && state.board.requests.some((r) => r.sessionId === x.id && occupiesPlace(r, now)),
            );
            const closures = state.closures.filter((c) => c.active && c.end > now);
            return (
              <div className="grid gap-5">
                <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                  <h3>Weekly timetable</h3>
                  <p className="text-sm text-ops-muted">Changes apply to every dated session from the effective date: table booking, the public calendar and the subscribed calendar. Every change needs a reason and is kept in the history below.</p>
                  <ul className="mt-3 grid gap-2">
                    {tt.weekly.map((w) => (
                      <li key={w.id} className="flex flex-wrap justify-between gap-2 border-t border-ops-line pt-2">
                        <span><strong>{DAY_NAMES[w.day]} {w.start}–{w.end}</strong> · {w.title}</span>
                        <span className="text-sm text-ops-muted">from {w.from}{w.until ? ` until ${w.until}` : ""}{w.active ? "" : " · removed"}</span>
                      </li>
                    ))}
                  </ul>
                  {form(
                    "Add or change a weekly session",
                    "timetable_weekly",
                    [
                      { key: "weekly", label: "Session to change (leave as new to add one)", options: [["", "New weekly session"], ...weeklyOptions], optional: true },
                      { key: "day", label: "Day", options: DAY_NAMES.map((n, i): [string, string] => [String(i), n]) },
                      { key: "start", label: "Start", type: "time" },
                      { key: "end", label: "End", type: "time" },
                      { key: "title", label: "Title" },
                      { key: "venue", label: "Venue", value: "James Kenneally Sports Hall, Hollyhill Ln, Gurranabraher, Cork" },
                      { key: "audience", label: "Audience", value: "All ages & abilities" },
                      { key: "capacity", label: "Capacity", type: "number", value: 12 },
                      { key: "tables", label: "Tables (1–6)", type: "number", value: 6 },
                      dateField("from", "Effective from"),
                      { key: "until", label: "Until (optional)", type: "date", optional: true },
                      { key: "active", label: "Status", options: [["true", "Running"], ["false", "Remove from the timetable"]] },
                      { key: "reason", label: "Reason for the change" },
                    ],
                    (d) => ({ ...d, active: d.active !== "false", day: Number(d.day), capacity: Number(d.capacity), tables: Number(d.tables) }),
                  )}
                </article>
                <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                  <h3>One date: move, cancel or add</h3>
                  <p className="text-sm text-ops-muted">Use this for one day only: a different time, a cancelled session, or an extra session. Other dates are not changed.</p>
                  {form(
                    "Change one date",
                    "timetable_override",
                    [
                      dateField("date", "Date"),
                      { key: "action", label: "What changes", options: [["retime", "Move this session to another time"], ["cancel", "Cancel this session"], ["extra", "Add an extra session"]] },
                      { key: "weekly", label: "Weekly session (for move or cancel)", options: [["", "Choose"], ...weeklyOptions], optional: true },
                      { key: "start", label: "New start (move or extra)", type: "time", optional: true },
                      { key: "end", label: "New end (move or extra)", type: "time", optional: true },
                      { key: "title", label: "Title (extra session)", optional: true },
                      { key: "venue", label: "Venue (extra session)", optional: true },
                      { key: "reason", label: "Reason" },
                    ],
                  )}
                  {tt.overrides.filter((o) => o.active).length > 0 && (
                    <ul className="mt-3 grid gap-2">
                      {tt.overrides.filter((o) => o.active).map((o) => (
                        <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-ops-line pt-2">
                          <span>{o.date}: {o.action === "cancel" ? "cancelled" : o.action === "retime" ? `moved to ${o.start}–${o.end}` : `extra ${o.title} ${o.start}–${o.end}`} · {o.reason}</span>
                          <button disabled={busy} onClick={async () => {
                            const values = await ask({
                              title: "Remove timetable change",
                              fields: [{ key: "reason", label: "Why is this change being removed?", required: true }],
                              confirmLabel: "Remove change",
                              destructive: true,
                            });
                            if (values?.reason) void act("timetable_remove_override", { override: o.id, reason: values.reason });
                          }} className="btn-danger">Remove change</button>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
                <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                  <h3>Closures</h3>
                  <p className="text-sm text-ops-muted">Public holidays and any closure stop table booking for the sessions they cover. Add a closure from Sessions &amp; hall; reopen it here when it is finished.</p>
                  {closures.length === 0 && <p className="ops-empty">No closures are active. Add one only when the normal timetable changes.</p>}
                  <ul className="mt-3 grid gap-2">
                    {closures.map((c) => (
                      <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-ops-line pt-2">
                        <span>{new Date(c.start).toLocaleDateString("en-IE", { timeZone: "Europe/Dublin", day: "numeric", month: "short" })} to {new Date(c.end).toLocaleDateString("en-IE", { timeZone: "Europe/Dublin", day: "numeric", month: "short", year: "numeric" })} · {c.reason}</span>
                        <button disabled={busy} onClick={async () => {
                          const values = await ask({
                            title: "Reopen closure",
                            fields: [{ key: "reason", label: "Why is the closure being reopened?", required: true }],
                            confirmLabel: "Reopen",
                            cancelLabel: "Keep as is",
                          });
                          if (values?.reason) void act("reopen_hall", { closure: c.id, reason: values.reason });
                        }}>Reopen</button>
                      </li>
                    ))}
                  </ul>
                </article>
                <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                  <h3>Bookings to review</h3>
                  <p className="text-sm text-ops-muted">These sessions changed or were closed while players held places. The players have been told. Confirm each place with the player, move it, or cancel it, then mark the session reviewed.</p>
                  {reviewSessions.length === 0 && <p className="ops-empty">No changed sessions currently need a booking review.</p>}
                  {reviewSessions.map((x) => (
                    <div key={x.id} className="mt-3 grid gap-2 border-t border-ops-line pt-2">
                      <strong>{x.label} · {new Date(x.start).toLocaleString("en-IE", { timeZone: "Europe/Dublin", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}{x.cancelled ? ` · closed: ${x.closedReason ?? "cancelled"}` : ""}</strong>
                      {state.board.requests.filter((r) => r.sessionId === x.id && occupiesPlace(r, now)).map((r) => (
                        <div key={r.id} className="flex flex-wrap items-center justify-between gap-2">
                          <span>{title(r.playerId)}{r.partnerName ? ` with ${r.partnerName}` : ""} · {r.tableId ? `Table ${r.tableId}, place ${(r.place ?? 0) + 1}` : "waiting list"}</span>
                          <button className="btn-danger" disabled={busy} onClick={() => void act("booking", { session: x.id, action: { type: "cancel", id: r.id } })}>Cancel place</button>
                        </div>
                      ))}
                      <button disabled={busy} onClick={() => void act("session_reviewed", { session: x.id, reason: "Reviewed by staff" })}>Mark reviewed</button>
                    </div>
                  ))}
                </article>
                <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                  <h3>Change history</h3>
                  <p className="text-sm text-ops-muted">Every timetable, one-date, closure and holiday change, with who made it and why. This list cannot be edited.</p>
                  {(state.timetableLog ?? []).length === 0 && <p className="ops-empty">No timetable changes have been recorded yet.</p>}
                  <ol className="mt-3 grid gap-2">
                    {[...(state.timetableLog ?? [])].reverse().map((e) => (
                      <li key={e.id} className="border-t border-ops-line pt-2">
                        <div className="text-sm text-ops-muted">{new Date(e.at).toLocaleString("en-IE", { timeZone: "Europe/Dublin", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })} · {title(e.actor)}</div>
                        <div>{e.summary}</div>
                        {e.reason && <div className="text-sm text-ops-muted">Reason: {e.reason}</div>}
                      </li>
                    ))}
                  </ol>
                </article>
              </div>
            );
          })()}
          {tab === "sessions" && can("events") && (
            <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
              {form(
                "Block the whole hall",
                "close_hall",
                [
                  {
                    key: "start",
                    label: "Closure starts (Ireland local time)",
                    type: "datetime-local",
                  },
                  {
                    key: "end",
                    label: "Closure ends (Ireland local time)",
                    type: "datetime-local",
                  },
                  { key: "reason", label: "Closure reason" },
                ],
                (d) => ({
                  ...d,
                  start: inDublin(String(d.start)),
                  end: inDublin(String(d.end)),
                }),
              )}
              {state.closures
                .filter((c) => c.active)
                .map((c) => (
                  <p key={c.id}>
                    {c.reason} ·{" "}
                    {new Date(c.start).toLocaleString("en-IE", {
                      timeZone: "Europe/Dublin",
                    })}{" "}
                    <button
                      onClick={async () => {
                        const values = await ask({
                          title: "Reopen hall",
                          fields: [
                            {
                              key: "reason",
                              label:
                                "Reason to reopen (cancelled bookings will not be restored)",
                              required: true,
                            },
                          ],
                          confirmLabel: "Reopen hall",
                          cancelLabel: "Keep as is",
                        });
                        const reason = values?.reason;
                        if (reason)
                          void act("reopen_hall", { closure: c.id, reason });
                      }}
                    >
                      Reopen hall
                    </button>
                  </p>
                ))}
            </article>
          )}
          {tab === "tournaments" &&
            (can("coach") ||
              can("events") ||
              state.events.some((e) => e.delegates.includes(actor))) && (
              <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                {form("Record an adult guest participant", "guest", [
                  ...nameFields(),
                  {
                    key: "event",
                    label: "Delegated event (if applicable)",
                    options: eventOptions,
                    optional: true,
                  },
                ])}
                <p>
                  Juniors must be registered with an authorized guardian through
                  the membership team.
                </p>
              </article>
            )}
          {tab === "tournaments" && (
            <article className="min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
              {form(
                "Propose an unlisted external event privately",
                "propose_event",
                [
                  { key: "name", label: "Proposed event name" },
                  dateField("date", "Event date"),
                  {
                    key: "source",
                    label: "Official HTTPS source (optional)",
                    optional: true,
                  },
                ],
              )}
              {state.eventDrafts.map((e) => (
                <p key={e.id}>
                  {e.name} · {e.date} ·{" "}
                  {e.linkedEvent ? "Linked by management" : "Private proposal"}
                </p>
              ))}
              {can("events") &&
                form("Link a proposal to an external event", "link_event", [
                  {
                    key: "draft",
                    label: "Proposal",
                    options: state.eventDrafts.map((e) => [e.id, e.name]),
                  },
                  {
                    key: "event",
                    label: "External event",
                    options: state.events
                      .filter((e) => e.external)
                      .map((e) => [e.id, e.name]),
                  },
                ])}
            </article>
          )}
          {tab === "tournaments" &&
            state.events
              .filter(
                (e) =>
                  e.state === "draft" &&
                  !e.external &&
                  (can("events") || e.delegates.includes(actor)),
              )
              .map((e) => (
                <article key={e.id}>
                  {form(
                    `Edit teams and seeding for ${e.name}`,
                    "event_teams",
                    e.teams.map((team, i) => ({
                      key: `team${i}`,
                      label: `Team / seed ${i + 1} (one singles player or two doubles players)`,
                      options: playerOptions,
                      multiple: true,
                      value: team,
                    })),
                    (d) => ({
                      event: e.id,
                      teams: e.teams.map((_, i) => d[`team${i}`]),
                    }),
                  )}
                </article>
              ))}
          {tab === "management" && (
            <>
              {can("access") && <article className="rounded-[14px] border border-ops-line bg-white p-5.5" aria-label="Table booking availability">
                <h3>Table booking availability</h3>
                <p>New table bookings: <strong>{state.settings.tableBookingsEnabled === false ? "Paused" : "Enabled"}</strong></p>
                <p>Published opening sessions provide the slots. Holidays and club closures still apply. Pausing keeps existing bookings; enabling refreshes the dated sessions from the timetable.</p>
                <div role="group" aria-label="Table booking controls">
                  <button disabled={busy || state.settings.tableBookingsEnabled === false} onClick={() => void act("booking_settings", { enabled: false })}>Pause table bookings</button>
                  <button className="btn-primary" disabled={busy || state.settings.tableBookingsEnabled !== false} onClick={() => void act("booking_settings", { enabled: true })}>Enable table bookings</button>
                </div>
              </article>}
              {can("access") && <article className="rounded-[14px] border border-ops-line bg-white p-5.5">
                <h3>Club feature availability</h3>
                <p>Changes apply to both clients after refresh and retain stored data. Google visibility does not configure the provider.</p>
                {clubFeatures.map((feature) => <label key={feature} className="flex gap-2 my-3">
                  <input type="checkbox" checked={featureEnabled(state, feature)} disabled={busy} onChange={(e) => void act("feature_settings", { feature, enabled: e.target.checked })} />
                  {({ news: "News", calendar: "Public calendar", eventArchive: "Event archive", sessions: "Member sessions & hall", applications: "Membership applications", google: "Google sign-in button", shop: "Club shop" })[feature]}
                </label>)}
                {form("Member app links", "member_app_settings", [
                  { key: "url", label: "Member app HTTPS address", value: state.settings.memberAppUrl ?? "https://ttclubs-app.ttclubsie.workers.dev" },
                  { key: "ready", label: "I have updated and tested the app and backend; send website members to the app", type: "checkbox", value: state.settings.memberAppReady === true },
                ])}
                <p>Leave readiness unchecked until the app has the current release. The website keeps its embedded workspace until then.</p>
                {form("Invite a management team member", "invite_manager", [
                  { key: "email", label: "Invited adult email", type: "email" },
                  { key: "permissions", label: "Invitation permissions", options: choice([...permissions]), multiple: true },
                ])}
                <p>Invitations expire after seven days. The recipient uses their own verified account and accepts explicitly. Delivery requires the email service; the invitation link can also be shared manually.</p>
                {(state.invitations ?? []).map((invitation) => <div key={invitation.id} className="ops-row">
                  <p>{invitation.email} · {invitation.permissions.join(", ")} · {invitation.status}{invitation.status === "pending" && !invitationAvailable(state, invitation, now) ? " (expired or issuer access removed)" : ""} · expires {new Date(invitation.expires).toLocaleDateString("en-IE")}</p>
                  {invitation.status === "pending" && <>
                    <a href={`#club=${club}&view=overview&invite=${encodeURIComponent(invitation.id)}`}>Open invitation</a>
                    <button disabled={busy} onClick={() => void act("revoke_invitation", { invitation: invitation.id })}>Revoke invitation</button>
                  </>}
                </div>)}
              </article>}
              <div className="ops-management-grid">
                {can("access") && (
                  <article className="ops-management-card--access min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                    {form("Grant or revoke management permissions", "grant", [
                      {
                        key: "player",
                        label: "Adult account",
                        options: opt(state.people.filter((p) => !p.junior)),
                      },
                      {
                        key: "permissions",
                        label:
                          "Current permissions to grant (empty revokes all)",
                        options: choice([...permissions]),
                        multiple: true,
                        optional: true,
                      },
                    ])}
                    <p>
                      Membership-team access grants membership tasks only.
                      Hosting and platform ownership are separate.
                    </p>
                    {Object.entries(state.grants).map(([id, roles]) => (
                      <p key={id}>
                        {title(id)}:{" "}
                        {roles.join(", ") || "no management access"}
                      </p>
                    ))}
                  </article>
                )}
                {can("membership") && (
                  <article className="ops-management-card--policies min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                    <p>New waiting-list offers last 60 minutes. Existing issued deadlines remain unchanged.</p>
                    {form(
                      "Trial and notification policy",
                      "operations_settings",
                      [
                        {
                          key: "trialMonths",
                          label: "Trial calendar months",
                          type: "number",
                          value: state.settings.trialMonths,
                        },
                        {
                          key: "reminders",
                          label: "Optional advance reminders",
                          options: [
                            ["10", "10 days before"],
                            ["3", "3 days before"],
                          ],
                          multiple: true,
                          optional: true,
                          value: state.settings.reminders.map(String),
                        },
                        {
                          key: "cancelHours",
                          label: "Cancellation cutoff hours",
                          type: "number",
                          value: state.settings.cancelHours,
                        },
                        {
                          key: "dailyDigest",
                          label: "Enable optional attendance digest",
                          type: "checkbox",
                          value: state.settings.dailyDigest,
                        },
                      ],
                      (d) => ({
                        ...d,
                        reminders: (d.reminders as string[]).map(Number),
                      }),
                    )}
                  </article>
                )}
                {can("privacy") && (
                  <article className="ops-management-card--content min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                    <p>Policy text is published only when you save it. Any suggested text below is a draft for management review.</p>
                    {form(
                      "Public safeguarding and privacy information",
                      "settings",
                      [
                        {
                          key: "privacy",
                          label: "Privacy contact",
                          value: state.settings.privacy,
                          optional: true,
                        },
                        {
                          key: "safeguarding",
                          label: "Safeguarding contact",
                          value: state.settings.safeguarding,
                          optional: true,
                        },
                        {
                          key: "policy",
                          label: "Approved policy text (review before saving)",
                          type: "textarea",
                          value: state.settings.policy || suggestedPolicy || "",
                          optional: true,
                        },
                        {
                          key: "retentionApproved",
                          label:
                            "Approve automated retention: operations 24 months, membership/payment 7 years, left-player private notes 12 months",
                          type: "checkbox",
                          value: state.settings.retentionApproved,
                        },
                        {
                          key: "reason",
                          label:
                            "Retention approval reference/reason (required if enabled)",
                          optional: true,
                        },
                      ],
                    )}
                  </article>
                )}
                {can("content") && (
                  <article className="ops-management-card--content min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                    {form("Publish club content / event news", "page", [
                      { key: "title", label: "Title" },
                      {
                        key: "kind",
                        label: "Kind",
                        options: choice(["page", "news", "policy", "event"]),
                      },
                      {
                        key: "body",
                        label: "Plain-text content",
                        type: "textarea",
                      },
                      {
                        key: "event",
                        label: "Linked event",
                        options: eventOptions,
                        optional: true,
                      },
                      { key: "published", label: "Publish", type: "checkbox" },
                    ])}
                  </article>
                )}
                {state.work.length > 0 && (
                  <article className="ops-management-card--policies min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                    <h3>Shared management work</h3>
                    {state.work.map((w) => (
                      <div className="border-b border-ops-line py-4" key={w.id}>
                        <h4>{w.title}</h4>
                        <p>
                          {w.state} ·{" "}
                          {w.assignee ? title(w.assignee) : "Unassigned"}
                        </p>
                        {w.comments.map((c, i) => (
                          <p key={i}>{c}</p>
                        ))}
                        <button
                          onClick={() =>
                            void act("work", {
                              work: w.id,
                              assignee: actor,
                              state: "claimed",
                              comment: "",
                            })
                          }
                        >
                          Claim
                        </button>
                        <button
                          onClick={() =>
                            void act("work", {
                              work: w.id,
                              assignee: "",
                              state: "open",
                              comment: "",
                            })
                          }
                        >
                          Release
                        </button>
                        <button
                          onClick={async () => {
                            const values = await ask({
                              title: "Resolve work item",
                              fields: [
                                {
                                  key: "comment",
                                  label: "Resolution / comment",
                                  required: true,
                                  multiline: true,
                                },
                              ],
                              confirmLabel: "Resolve",
                            });
                            const comment = values?.comment;
                            if (comment)
                              void act("work", {
                                work: w.id,
                                assignee: actor,
                                state: "resolved",
                                comment,
                              });
                          }}
                        >
                          Resolve with note
                        </button>
                      </div>
                    ))}
                  </article>
                )}
                <article className="ops-management-card--content min-w-0 rounded-[14px] border border-ops-line bg-white p-5.5 shadow-[0_6px_20px_rgba(20,45,37,0.05)]">
                  <h3>Published club information</h3>
                  <p>Privacy: {state.settings.privacy || "Not configured"}</p>
                  <p>
                    Safeguarding:{" "}
                    {state.settings.safeguarding || "Not configured"}
                  </p>
                  <p>
                    {state.settings.policy ||
                      "Club policy text is not configured."}
                  </p>
                  {state.pages
                    .filter((p) => p.published)
                    .map((p) => (
                      <div key={p.id}>
                        <h4>{p.title}</h4>
                        <p>{p.body}</p>
                      </div>
                    ))}
                  <button
                    onClick={() =>
                      exportJson(state, "permitted-club-data.json")
                    }
                  >
                    Export data visible to your account
                  </button>
                </article>
              </div>
              {can("access") && (
                <details className="ops-management-card--policies">
                  <summary>Audited changes ({state.audit.length})</summary>
                  {state.audit
                    .slice(-50)
                    .reverse()
                    .map((a) => (
                      <p key={`${a.actor}:${a.id}`}>
                        {a.at} · {title(a.actor)} · {a.action}
                      </p>
                    ))}
                </details>
              )}
            </>
          )}
          </div>
          </div>
        </>
      )}
    </section>
  );
}

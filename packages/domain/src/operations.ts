import { shopTransition, privateShop, validateShop, shopAudit, orderBalance, type Shop, type ShopMedia, type ShopEvent } from "./club-shop.ts";
// Shared application rules: used by the browser's synthetic adapter and the server.
// Only the server supplies the authenticated principal and commits authoritative state.
import { bookingUpdate, occupiesPlace, OFFER_MINUTES } from "./session-booking.ts";
import { IE_PUBLIC_HOLIDAYS } from "./holidays.ts";
import {
  addDays,
  DAY_NAMES,
  defaultTimetable,
  describeWeekly,
  generateSessions,
  isClock,
  isIsoDate,
  weekday,
  type DateOverride,
  type Timetable,
  type WeeklyDefinition,
} from "./timetable.ts";
import type {
  BookingBoard,
  PracticeSession,
  TableUse,
} from "./session-booking.ts";

export const permissions = [
  "access",
  "membership",
  "booking",
  "attendance",
  "events",
  "coach",
  "content",
  "communications",
  "privacy",
  "shop",
] as const;
export type Permission = (typeof permissions)[number];
export const clubFeatures = ["news", "calendar", "eventArchive", "sessions", "applications", "google", "shop"] as const;
export type ClubFeature = (typeof clubFeatures)[number];
export type AlternateContact = { id: string; label: string; kind: "email" | "mobile"; value: string };
export type ManagementInvitation = {
  id: string; email: string; permissions: Permission[]; issuer: string;
  created: number; expires: number; status: "pending" | "accepted" | "revoked"; acceptedBy?: string;
};
export function featureEnabled(s: ClubState, feature: ClubFeature) {
  return feature === "shop" ? s.settings.features?.shop === true : s.settings.features?.[feature] !== false;
}
export function memberAppAddress(s: ClubState): string | null {
  if (s.settings.memberAppReady !== true || !s.settings.memberAppUrl) return null;
  try {
    const url = new URL(s.settings.memberAppUrl);
    if (url.protocol === "https:" && !url.username && !url.password && url.pathname === "/" && !url.search && !url.hash) return url.origin;
  } catch { /* Invalid/old configuration must retain embedded navigation. */ }
  return null;
}
export function invitationAvailable(s: ClubState, invitation: ManagementInvitation, now: number) {
  return invitation.status === "pending" && invitation.expires > now && may(s, invitation.issuer, "access");
}
export type Person = {
  id: string;
  name: string;
  firstName?: string;
  lastName?: string;
  nickname?: string;
  dateOfBirth?: string;
  ageGroup?: "Junior" | "Adult";
  email: string;
  emailVerified: boolean;
  mobile: string;
  junior: boolean;
  guardians: string[];
  status: "pending" | "player" | "guest" | "left" | "subscriber";
  /** Optional address for a claim invitation. Not a login and never grants access. */
  recordEmail?: string;
  marketing: boolean;
  leftOn?: string;
  consentAt?: string;
  consentBy?: string;
  accountLinked?: boolean;
  trialStartedAt?: string;
  alternateContacts?: AlternateContact[];
  /** Manual follow-up preference; never changes the verified Auth delivery address. */
  primaryContact?: string;
};
export type Plan = {
  id: string;
  name: string;
  months: number;
  price: number;
  entitlement: string;
  active: boolean;
};
export type Membership = {
  id: string;
  player: string;
  plan: string;
  start: string;
  end: string;
  status: "active" | "trial" | "cancelled";
  payment: "unpaid" | "partial" | "paid" | "waived";
  amount: number;
  receivedOn: string;
  reference: string;
  snapshot: Plan | null;
  renewalOf?: string;
};
export type ClubSession = PracticeSession & {
  capacity: number;
  cancelled: boolean;
  tables: number;
  venue?: string;
  /** timetable: generated from the club timetable; manual: created by a session command (camps, programmes). */
  source?: "timetable" | "manual";
  /** Why the session is closed or cancelled, when it is. */
  closedReason?: string;
  /** Set when a change affects bookings; cleared by staff review. */
  changedAt?: number;
  reviewedAt?: number;
};
export type AttendanceRecord = {
  id: string;
  session: string;
  player: string;
  at: string;
  source: "app" | "manual" | "venue_qr";
  membership: string;
  corrected: boolean;
  reason?: string;
};
export type MatchStatus =
  | "draft"
  | "awaiting_review"
  | "changes_requested"
  | "confirmed"
  | "auto_approved"
  | "reported"
  | "incomplete"
  | "bye";
export type ClubMatch = {
  id: string;
  event: string;
  session: string;
  sides: string[][];
  bestOf: number;
  games: number[][];
  aggregate: number[] | null;
  author: string;
  status: MatchStatus;
  submitted: number;
  deadline: number;
  reviewEligible: string[];
  reason: string;
  table: string;
  round: number;
  next: string;
  nextSlot: number;
  playedOn: string;
  draftEvent?: string;
};
export type Competition = {
  id: string;
  name: string;
  date: string;
  session: string;
  external: boolean;
  format: "round_robin" | "single_elimination";
  teams: string[][];
  delegates: string[];
  state: "draft" | "published" | "in_progress" | "completed" | "cancelled";
  bestOf: number;
  winPoints: number;
  lossPoints: number;
  source: string;
  tieBreaks?: string[];
};
export type Reflection = {
  id: string;
  match: string;
  player: string;
  good: string[];
  improve: string[];
  note: string;
  updatedBy: string;
};
export type Notice = {
  id: string;
  to: string;
  kind: string;
  subject: string;
  entity: string;
  created: string;
  email: "pending" | "sending" | "sent" | "suppressed" | "failed";
  attempts: number;
  key: string;
  category?: Permission;
  /** Set once the person it was sent to has seen it, so it is not shown again. */
  readAt?: string;
  membershipEnd?: string;
  error?: string;
  leaseUntil?: number;
  firstAttempt?: number;
};
export type Work = {
  id: string;
  title: string;
  player: string;
  state: "open" | "claimed" | "resolved";
  assignee: string;
  comments: string[];
  permission?: Permission;
};
export type Assessment = {
  id: string;
  player: string;
  strengths: string;
  improvements: string;
  goals: string;
  family: string;
  coach: string;
  published: boolean;
};
export type RecordClaim = {
  id: string;
  player: string;
  email: string;
  issuer: string;
  created: number;
  expires: number;
  status: "pending" | "accepted" | "revoked";
  acceptedBy?: string;
};

export interface ClubState {
  schema: 1;
  club: string;
  name: string;
  owner: string;
  version: number;
  people: Person[];
  grants: Record<string, Permission[]>;
  invitations?: ManagementInvitation[];
  claims?: RecordClaim[];
  plans: Plan[];
  memberships: Membership[];
  payments: {
    id: string;
    membership: string;
    amount: number;
    date: string;
    method: string;
    reference: string;
    recordedBy: string;
  }[];
  sessions: ClubSession[];
  /** Weekly sessions and one-date changes. Missing in older clubs: seeded with the confirmed timetable. */
  timetable?: Timetable;
  /** Append-only, plain-language history of timetable, closure and holiday changes. */
  timetableLog?: { id: string; at: string; actor: string; summary: string; reason: string }[];
  board: BookingBoard;
  attendance: AttendanceRecord[];
  absences: { session: string; player: string }[];
  events: Competition[];
  matches: ClubMatch[];
  reflections: Reflection[];
  notes: { id: string; player: string; body: string; author: string }[];
  assessments: Assessment[];
  notices: Notice[];
  work: Work[];
  pages: {
    id: string;
    title: string;
    body: string;
    kind: string;
    published: boolean;
    event: string;
  }[];
  settings: {
    features?: Partial<Record<ClubFeature, boolean>>;
    memberAppUrl?: string;
    memberAppReady?: boolean;
    tableBookingsEnabled?: boolean;
    trialMonths: number;
    holdMinutes: number;
    cancelHours: number;
    reminders: number[];
    privacy: string;
    safeguarding: string;
    policy: string;
    dailyDigest: boolean;
    digestTime?: string;
    retentionApproved?: boolean;
  };
  tags: { id: string; label: string; active: boolean }[];
  audit: {
    id: string;
    actor: string;
    action: string;
    at: string;
    reason?: string;
    changes: Record<string, unknown>;
    acknowledgementSelected?: boolean;
  }[];
  processed: string[];
  challenges: { hash: string; session: string; expires: number }[];
  publicHolidays: {
    date: string;
    name: string;
    decision: "pending" | "closed" | "open";
    decidedAt?: number;
    decidedBy?: string;
  }[];
  closures: {
    id: string;
    start: number;
    end: number;
    reason: string;
    active: boolean;
  }[];
  eventDrafts: {
    id: string;
    author: string;
    name: string;
    date: string;
    source: string;
    linkedEvent: string;
  }[];
  website?: string;
  shop?: Shop;
}
export type Principal = {
  id: string;
  email: string;
  verified: boolean;
  emailVerified?: boolean;
  name?: string;
  system?: boolean;
  shopUpload?: ShopMedia; // server-created only after validating uploaded bytes
};
export type ClubCommand = {
  id: string;
  type: string;
  data: Record<string, unknown>;
  expectedVersion?: number;
};
const defaultTags = [
  "forehand",
  "backhand",
  "serving",
  "serve receive",
  "chopping",
  "blocking",
  "footwork",
  "spin reading",
  "placement",
  "tactics",
];
export function emptyClub(
  club: string,
  name: string,
  owner: string,
): ClubState {
  return {
    schema: 1,
    club,
    name,
    owner,
    version: 0,
    people: [],
    grants: {},
    plans: [],
    memberships: [],
    payments: [],
    sessions: [],
    board: { tables: {}, requests: [] },
    attendance: [],
    absences: [],
    events: [],
    matches: [],
    reflections: [],
    notes: [],
    assessments: [],
    notices: [],
    work: [],
    pages: [],
    settings: {
      trialMonths: 1,
      holdMinutes: OFFER_MINUTES,
      cancelHours: 2,
      reminders: [],
      privacy: "",
      safeguarding: "",
      policy: "",
      dailyDigest: false,
    },
    tags: defaultTags.map((id) => ({ id, label: id, active: true })),
    audit: [],
    processed: [],
    challenges: [],
    closures: [],
    publicHolidays: [],
    eventDrafts: [],
  };
}
/** Read compatibility only: never replace saved records or persist a read implicitly. */
export function upgradeClubState(value: unknown): ClubState {
  const record = (item: unknown) => item !== null && typeof item === "object" && !Array.isArray(item);
  requireValue(record(value), "Saved club data is unavailable. Refresh and check the backend deployment.");
  const state = value as ClubState;
  requireValue(state.schema === 1 && typeof state.club === "string" && typeof state.owner === "string" && Number.isInteger(state.version),
    "Saved club data has an unsupported format. No records have been reset.");
  const collections = ["people", "plans", "memberships", "payments", "sessions", "attendance", "absences", "events", "matches", "reflections", "notes", "assessments", "notices", "work", "pages", "tags", "audit", "processed", "challenges", "closures", "eventDrafts"] as const;
  for (const field of collections)
    requireValue(Array.isArray(state[field]), `Saved club data has invalid ${field}. No records have been reset; check the backend/data version.`);
  requireValue(record(state.grants) && record(state.settings) && Array.isArray(state.settings.reminders),
    "Saved club settings or permissions are incomplete. No records have been reset.");
  if (state.shop !== undefined) validateShop(state.shop);
  requireValue(state.invitations === undefined || Array.isArray(state.invitations), "Saved invitations are invalid. No invitations have been reset.");
  for (const invitation of state.invitations ?? [])
    requireValue(record(invitation) && typeof invitation.id === "string" && typeof invitation.email === "string" && typeof invitation.issuer === "string" && Array.isArray(invitation.permissions) && invitation.permissions.every((p) => permissions.includes(p)) && Number.isFinite(invitation.created) && Number.isFinite(invitation.expires) && ["pending", "accepted", "revoked"].includes(invitation.status), "Saved management invitation has an unsupported format. No data has been reset.");
  requireValue(state.settings.features === undefined || (record(state.settings.features) && Object.entries(state.settings.features).every(([key, enabled]) => clubFeatures.includes(key as ClubFeature) && typeof enabled === "boolean")), "Saved feature switches are invalid.");
  for (const p of state.people) {
    requireValue(record(p), "Saved person data is invalid.");
    requireValue(p.alternateContacts === undefined || (Array.isArray(p.alternateContacts) && p.alternateContacts.every((contact) => record(contact) && typeof contact.id === "string" && typeof contact.label === "string" && typeof contact.value === "string" && ["email", "mobile"].includes(contact.kind))), "Saved alternate contacts are invalid. No data has been reset.");
  }
  requireValue(record(state.board) && record(state.board.tables) && Array.isArray(state.board.requests),
    "Saved club booking inventory is incomplete. No reservations have been reset.");
  requireValue(state.publicHolidays === undefined || Array.isArray(state.publicHolidays),
    "Saved club holiday data is invalid. No closure decisions have been reset.");
  requireValue(state.timetable === undefined || (record(state.timetable) && Array.isArray(state.timetable.weekly) && Array.isArray(state.timetable.overrides)),
    "Saved club timetable is incomplete. No opening hours have been reset.");
  requireValue(state.timetableLog === undefined || Array.isArray(state.timetableLog),
    "Saved club timetable history is invalid. No history has been reset.");
  // This collection did not exist in the original pilot state. Preserve all other values and revision.
  return state.publicHolidays === undefined ? { ...state, publicHolidays: [] } : state;
}

export function may(state: ClubState, actor: string, permission: Permission) {
  return (
    actor === state.owner || Boolean(state.grants[actor]?.includes(permission))
  );
}
export function represents(state: ClubState, actor: string, player: string) {
  const target = state.people.find((p) => p.id === player);
  const guardian = state.people.find((p) => p.id === actor);
  return (
    actor === player ||
    Boolean(
      target?.junior &&
        guardian &&
        !guardian.junior &&
        guardian.status !== "left" &&
        target.guardians.includes(actor),
    )
  );
}
/** Midnight in Europe/Dublin for a YYYY-MM-DD date, as epoch milliseconds. */
export function dublinMidnight(date: string) {
  const utc = Date.parse(`${date}T00:00:00Z`);
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Dublin",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(utc));
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return utc - (hour * 60 + minute) * 60000;
}
function addDay(date: string) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);
}
/** Administrator warnings: upcoming public holidays with no decision, and sessions on a closed day. */
export function closureWarnings(s: ClubState, now: number) {
  const today = new Date(now).toISOString().slice(0, 10);
  const horizon = new Date(now + 60 * 86400000).toISOString().slice(0, 10);
  const warnings: string[] = [];
  for (const h of s.publicHolidays ?? []) {
    if (h.decision === "pending" && h.date >= today && h.date <= horizon)
      warnings.push(`Public holiday ${h.name} on ${h.date} has no decision yet.`);
  }
  for (const session of s.sessions) {
    if (session.cancelled || session.end <= now) continue;
    const closure = s.closures.find((c) => c.active && c.start < session.end && c.end > session.start);
    if (closure) warnings.push(`Session ${session.label} falls on a closed day (${closure.reason}).`);
  }
  return warnings;
}
export function localDay(now: number) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Europe/Dublin",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const value = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${value("year")}-${value("month")}-${value("day")}`;
}
export function addCalendarMonths(day: string, months: number) {
  const [y, m, d] = day.split("-").map(Number);
  const end = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, end)))
    .toISOString()
    .slice(0, 10);
}
export function membershipAt(
  s: ClubState,
  player: string,
  day: string,
): string {
  const records = s.memberships.filter(
    (m) => m.player === player && m.status !== "cancelled",
  );
  if (
    records.some((m) => m.status === "active" && m.start <= day && m.end >= day)
  )
    return "active";
  if (
    records.some((m) => m.status === "trial" && m.start <= day && m.end >= day)
  )
    return "trial";
  return records.some((m) => m.end < day) ? "expired" : "none";
}
export function scoreResult(
  match: Pick<ClubMatch, "games" | "aggregate" | "bestOf">,
) {
  const needed = Math.ceil(match.bestOf / 2);
  let wins = [0, 0];
  let points = [0, 0];
  for (const game of match.games) {
    const [a, b] = game;
    if (
      game.length !== 2 ||
      !Number.isInteger(a) ||
      !Number.isInteger(b) ||
      Math.min(a, b) < 0 ||
      Math.max(a, b) > 200 ||
      wins.includes(needed) ||
      Math.max(a, b) < 11 ||
      Math.abs(a - b) < 2 ||
      (Math.max(a, b) > 11 && Math.abs(a - b) !== 2)
    )
      throw new Error("Invalid game score or games after the match was won.");
    wins[a > b ? 0 : 1]++;
    points[0] += a;
    points[1] += b;
  }
  if (match.aggregate) {
    if (
      match.aggregate.length !== 2 ||
      match.aggregate.some((x) => !Number.isInteger(x) || x < 0) ||
      Math.max(...match.aggregate) !== needed ||
      Math.min(...match.aggregate) >= needed ||
      (match.games.length > 0 && match.aggregate.some((x, i) => x !== wins[i]))
    )
      throw new Error(
        "Aggregate score is inconsistent with the match format/games.",
      );
    wins = match.aggregate;
  }
  if (!wins.includes(needed))
    throw new Error(
      "A completed match must have a winner. Mark unfinished games incomplete.",
    );
  return { wins, points, winner: wins[0] > wins[1] ? 0 : 1 };
}
function requireValue(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
function text(data: Record<string, unknown>, key: string, max = 2000) {
  const v = data[key];
  requireValue(
    typeof v === "string" && v.trim().length <= max,
    `Invalid ${key}.`,
  );
  return v.trim();
}
function optionalText(data: Record<string, unknown>, key: string, max: number) {
  return data[key] === undefined ? "" : text(data, key, max);
}
function reconcileContactPreference(p: Person) {
  if (!p.primaryContact) return;
  const valid = p.primaryContact === "email" ? Boolean(p.email) : p.primaryContact === "mobile" ? Boolean(p.mobile) : p.alternateContacts?.some((contact) => contact.id === p.primaryContact);
  if (!valid) p.primaryContact = p.email ? "email" : p.mobile ? "mobile" : p.alternateContacts?.[0]?.id;
}
/** Mobile numbers are stored in international format (+ then country code and number).
    Irish mobiles: 0 then 83, 85, 86, 87 or 89 then seven digits (ten digits), or +353 with the same nine digits.
    Other countries: digits only, 6 to 14 after the country code, no leading zero.
    Forms send a country code and a national number; legacy `mobile` text is kept when neither is sent. */
function mobileFrom(data: Record<string, unknown>) {
  const country = optionalText(data, "mobileCountry", 6);
  const number = optionalText(data, "mobileNumber", 20);
  if (!country && !number) return optionalText(data, "mobile", 30);
  if (!number) return "";
  const refused = "Enter a valid mobile number. Irish mobiles have ten digits starting 083, 085, 086, 087 or 089, for example 087 123 4567.";
  // Only digits, spaces, hyphens, brackets, dots and a leading plus are allowed.
  requireValue(/^\+?[0-9 ()\-.]+$/.test(number), refused);
  const compact = number.replace(/[ ()\-.]/g, "");
  if (country === "+353" || compact.startsWith("+353")) {
    let national = compact.startsWith("+353") ? compact.slice(4) : compact;
    if (national.startsWith("0")) national = national.slice(1);
    requireValue(/^8[35679][0-9]{7}$/.test(national), refused);
    return `+353${national}`;
  }
  requireValue(!compact.startsWith("+") && !compact.startsWith("0"), "Enter the mobile number without the country code or a leading zero.");
  const international = `${country}${compact}`;
  requireValue(/^\+[1-9][0-9]{6,14}$/.test(international), "Enter a valid mobile number for the chosen country.");
  return international;
}
/** Whole years between a date of birth and a date, both YYYY-MM-DD. */
function ageOn(dateOfBirth: string, today: string) {
  const [by, bm, bd] = dateOfBirth.split("-").map(Number);
  const [ty, tm, td] = today.split("-").map(Number);
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age -= 1;
  return age;
}

export function ageGroup(
  dateOfBirth: string,
  today: string,
): "Junior" | "Adult" {
  return ageOn(dateOfBirth, today) < 18 ? "Junior" : "Adult";
}
/** Under 18 must be registered as a junior through a guardian; a junior must be under 18. */
function dateOfBirthFrom(data: Record<string, unknown>, required: boolean, asJunior: boolean) {
  const raw = optionalText(data, "dateOfBirth", 10);
  if (!raw) {
    requireValue(!required, "A date of birth is required for a junior player.");
    return "";
  }
  requireValue(
    /^\d{4}-\d{2}-\d{2}$/.test(raw) && !Number.isNaN(Date.parse(raw)),
    "Date of birth must be a full date: day, month and four-digit year.",
  );
  requireValue(
    Number(raw.slice(0, 4)) >= 1900,
    "Enter the full four-digit year of birth (1900 or later).",
  );
  const today = new Date().toISOString().slice(0, 10);
  requireValue(raw <= today, "Date of birth cannot be in the future.");
  const group = ageGroup(raw, today);
  requireValue(
    asJunior || group === "Adult",
    "This person is under 18. Register them as a junior player through their guardian's account, not as an adult.",
  );
  requireValue(
    !asJunior || group === "Junior",
    "A junior player must be under 18. Register this person as an adult with their own account.",
  );
  return raw;
}
/** First name and second name are stored separately; the full name is derived. Legacy `name`-only requests still work. */
function namePartsFrom(data: Record<string, unknown>) {
  const firstName = optionalText(data, "firstName", 60);
  const lastName = optionalText(data, "lastName", 60);
  const nickname = optionalText(data, "nickname", 40);
  if (!firstName && !lastName) return { name: nonempty(data, "name"), nickname };
  requireValue(
    Boolean(firstName) && Boolean(lastName),
    "First name and second name are both required.",
  );
  return { name: `${firstName} ${lastName}`, firstName, lastName, nickname };
}
function nonempty(data: Record<string, unknown>, key: string, max = 120) {
  const v = text(data, key, max);
  requireValue(v.length > 0, `${key} is required.`);
  return v;
}
function number(
  data: Record<string, unknown>,
  key: string,
  min: number,
  max: number,
) {
  const v = Number(data[key]);
  requireValue(Number.isInteger(v) && v >= min && v <= max, `Invalid ${key}.`);
  return v;
}
function list(data: Record<string, unknown>, key: string) {
  requireValue(
    Array.isArray(data[key]) &&
      (data[key] as unknown[]).every((x) => typeof x === "string") &&
      (data[key] as string[]).length <= 200,
    `Invalid ${key}.`,
  );
  return [...new Set(data[key] as string[])];
}
function date(data: Record<string, unknown>, key: string) {
  const v = text(data, key, 10);
  requireValue(
    /^\d{4}-\d{2}-\d{2}$/.test(v) &&
      !isNaN(Date.parse(v)) &&
      new Date(v).toISOString().slice(0, 10) === v,
    `Invalid ${key}.`,
  );
  return v;
}
function person(s: ClubState, id: string) {
  const p = s.people.find((x) => x.id === id);
  requireValue(p, "Player not found in this club.");
  return p;
}
function recipients(s: ClubState, player: string) {
  const p = person(s, player);
  return p.junior
    ? p.guardians.filter((g) => represents(s, g, player))
    : [p.id];
}
function notice(
  s: ClubState,
  to: string,
  kind: string,
  subject: string,
  entity: string,
  now: number,
  key: string,
  category?: Permission,
  membershipEnd?: string,
) {
  if (s.notices.some((n) => n.key === key)) return;
  s.notices.push({
    id: key,
    to,
    kind,
    subject,
    entity,
    created: new Date(now).toISOString(),
    email: "pending",
    attempts: 0,
    key,
    category,
    membershipEnd,
  });
  const contact = s.people.find((p) => p.id === to);
  if (
    contact &&
    (!contact.emailVerified || !contact.email) &&
    !s.work.some((w) => w.id === `email:${to}`)
  )
    s.work.push({
      id: `email:${to}`,
      title: "Verified email required for club communication",
      permission: "communications",
      player: to,
      state: "open",
      assignee: "",
      comments: [],
    });
}
function notify(
  s: ClubState,
  player: string,
  kind: string,
  entity: string,
  now: number,
  key: string,
  subject = "Your club record has been updated",
) {
  for (const to of recipients(s, player))
    notice(s, to, kind, subject, entity, now, `${key}:${to}`);
}
function shopEffects(s: ClubState, events: ShopEvent[], now: number, key: string) {
  for (const [index, e] of events.entries()) {
    if (e.buyer) notice(s, e.buyer, "shop_order", e.subject, e.order, now, `${key}:shop:${index}:${e.buyer}`);
    if (e.staff) {
      for (const p of s.people.filter(p => may(s, p.id, "shop"))) notice(s, p.id, "shop_staff", e.subject, e.order, now, `${key}:shop:${index}:${p.id}`, "shop");
      if (!s.work.some(w => w.id === `shop:${e.order}`)) s.work.push({ id: `shop:${e.order}`, title: "Shop order needs review", player: "", state: "open", assignee: "", comments: [], permission: "shop" });
    }
  }
  for (const work of s.work.filter(w => w.id.startsWith("shop:"))) {
    const order = s.shop?.orders.find(o => `shop:${o.id}` === work.id);
    if (order) work.state = order.cancelRequested || ["requested", "accepted", "ready"].includes(order.status) || (["cancelled", "declined", "expired"].includes(order.status) && orderBalance(order).paid > 0) ? "open" : "resolved";
  }
}
function staffNotice(
  s: ClubState,
  permission: Permission,
  kind: string,
  entity: string,
  now: number,
  key: string,
) {
  for (const p of s.people.filter((p) => may(s, p.id, permission)))
    notice(
      s,
      p.id,
      kind,
      "A club item needs your attention. Sign in to view it.",
      entity,
      now,
      `${key}:${p.id}`,
      permission,
    );
}
function checkIn(
  s: ClubState,
  player: string,
  occurrence: string,
  source: AttendanceRecord["source"],
  now: number,
  id: string,
) {
  const session = s.sessions.find((x) => x.id === occurrence);
  requireValue(
    session && !session.cancelled && now >= session.start && now < session.end,
    "Attendance is available only during the session.",
  );
  person(s, player);
  if (
    s.attendance.some(
      (x) => x.session === occurrence && x.player === player && !x.corrected,
    )
  )
    return;
  let membership = membershipAt(s, player, localDay(now));
  if (membership === "active") {
    const end = s.memberships
      .filter(
        (m) =>
          m.player === player &&
          m.status === "active" &&
          m.start <= localDay(now) &&
          m.end >= localDay(now),
      )
      .map((m) => m.end)
      .sort()
      .at(-1);
    if (end && Date.parse(end) - Date.parse(localDay(now)) <= 10 * 86400000)
      membership = "approaching_expiry";
  }
  s.attendance.push({
    id,
    session: occurrence,
    player,
    at: new Date(now).toISOString(),
    source,
    membership,
    corrected: false,
  });
  s.absences = s.absences.filter(
    (x) => x.player !== player || x.session !== occurrence,
  );
  if (!["active", "approaching_expiry", "trial"].includes(membership)) {
    const key = `attendance:${occurrence}:${player}`;
    if (!s.work.some((w) => w.id === key))
      s.work.push({
        id: key,
        title: `Attendance: ${membership} membership`,
        player,
        state: "open",
        assignee: "",
        comments: [],
      });
    staffNotice(s, "membership", "membership_follow_up", key, now, key);
  }
}
function matchFor(s: ClubState, id: string) {
  const m = s.matches.find((x) => x.id === id);
  requireValue(m, "Match not found.");
  return m;
}
function eventFor(s: ClubState, id: string) {
  const e = s.events.find((x) => x.id === id);
  requireValue(e, "Tournament not found.");
  return e;
}
function organizer(s: ClubState, actor: string, event: Competition) {
  return (
    may(s, actor, "events") ||
    may(s, actor, "coach") ||
    event.delegates.includes(actor)
  );
}
function newMatch(
  id: string,
  author: string,
  sides: string[][],
  bestOf: number,
  event = "",
  session = "",
  now = Date.now(),
): ClubMatch {
  return {
    id,
    event,
    session,
    sides,
    bestOf,
    games: [],
    aggregate: null,
    author,
    status: "draft",
    submitted: 0,
    deadline: 0,
    reviewEligible: [],
    reason: "",
    table: "",
    round: 1,
    next: "",
    nextSlot: 0,
    playedOn: localDay(now),
  };
}
function advanceBracket(s: ClubState, match: ClubMatch) {
  if (!match.next || !["confirmed", "auto_approved"].includes(match.status))
    return;
  const next = matchFor(s, match.next);
  const team = match.sides[scoreResult(match).winner];
  if (
    next.sides[match.nextSlot].length &&
    next.sides[match.nextSlot].join("|") !== team.join("|")
  ) {
    invalidateDependents(s, next);
    next.games = [];
    next.aggregate = null;
    next.status = "draft";
    next.reviewEligible = [];
    next.reason =
      "Upstream participant changed; previous score retained in audit. A fresh result is required.";
  }
  next.sides[match.nextSlot] = team;
}
function bracketReady(s: ClubState, match: ClubMatch) {
  if (match.round <= 1) return true;
  const parents = s.matches.filter((m) => m.next === match.id);
  if (parents.length !== 2) return false;
  return parents.every((parent) => {
    if (!["confirmed", "auto_approved", "bye"].includes(parent.status))
      return false;
    const team =
      parent.status === "bye"
        ? parent.sides.find((t) => t.length)!
        : parent.sides[scoreResult(parent).winner];
    return team.join("|") === match.sides[parent.nextSlot].join("|");
  });
}
function invalidateDependents(
  s: ClubState,
  match: ClubMatch,
  seen = new Set<string>(),
) {
  if (!match.next || seen.has(match.id)) return;
  seen.add(match.id);
  const next = matchFor(s, match.next);
  if (next.games.length || next.aggregate) next.status = "changes_requested";
  else {
    next.status = "draft";
    next.sides[match.nextSlot] = [];
  }
  next.reason =
    "An upstream result changed. Resolve the earlier round before confirming this match.";
  invalidateDependents(s, next, seen);
}
export function standings(s: ClubState, event: Competition) {
  const rows = event.teams.map((team) => ({
    team,
    played: 0,
    won: 0,
    lost: 0,
    games: 0,
    pointsDifference: 0,
    points: 0,
    headToHead: 0,
  }));
  for (const m of s.matches.filter(
    (m) =>
      m.event === event.id && ["confirmed", "auto_approved"].includes(m.status),
  )) {
    const result = scoreResult(m);
    m.sides.forEach((team, side) => {
      const row = rows.find((r) => r.team.join("|") === team.join("|"));
      if (!row) return;
      row.played++;
      row.won += result.winner === side ? 1 : 0;
      row.lost += result.winner !== side ? 1 : 0;
      row.games += result.wins[side] - result.wins[1 - side];
      row.pointsDifference += result.points[side] - result.points[1 - side];
      row.points += result.winner === side ? event.winPoints : event.lossPoints;
    });
  }
  for (const m of s.matches.filter(
    (m) =>
      m.event === event.id && ["confirmed", "auto_approved"].includes(m.status),
  )) {
    const a = rows.find((r) => r.team.join() === m.sides[0].join()),
      b = rows.find((r) => r.team.join() === m.sides[1].join());
    if (a && b && a.points === b.points) {
      const winner = scoreResult(m).winner;
      a.headToHead += winner === 0 ? event.winPoints : event.lossPoints;
      b.headToHead += winner === 1 ? event.winPoints : event.lossPoints;
    }
  }
  const order = event.tieBreaks ?? ["game_difference", "point_difference"];
  const value = (r: (typeof rows)[number], rule: string) =>
    rule === "head_to_head"
      ? r.headToHead
      : rule === "game_difference"
        ? r.games
        : r.pointsDifference;
  return rows.sort(
    (a, b) =>
      b.points - a.points ||
      order
        .map((rule) => value(b, rule) - value(a, rule))
        .find((diff) => diff !== 0) ||
      a.team.join().localeCompare(b.team.join()),
  );
}
export function coachingSummary(
  s: ClubState,
  event = "",
  from = "",
  to = "",
  selectedPlayers: string[] = [],
) {
  const matches = s.matches.filter(
    (m) =>
      (!event || m.event === event) &&
      (!from || m.playedOn >= from) &&
      (!to || m.playedOn <= to),
  );
  const refs = s.reflections.filter(
    (r) =>
      matches.some((m) => m.id === r.match) &&
      (!selectedPlayers.length || selectedPlayers.includes(r.player)),
  );
  const players = new Set(refs.map((r) => r.player));
  return {
    reportingPlayers: players.size,
    reflections: refs.length,
    contributions: refs,
    tags: s.tags.map((tag) => ({
      ...tag,
      good: new Set(
        refs
          .filter((r) => r.good.includes(tag.id))
          .map((r) => `${r.player}:${r.match}`),
      ).size,
      improve: new Set(
        refs
          .filter((r) => r.improve.includes(tag.id))
          .map((r) => `${r.player}:${r.match}`),
      ).size,
      improvePlayers: new Set(
        refs.filter((r) => r.improve.includes(tag.id)).map((r) => r.player),
      ).size,
    })),
  };
}
export function notificationEligible(s: ClubState, n: Notice, now: number) {
  if (n.kind === "shop_order") return Boolean(s.shop?.orders.some(o => o.id === n.entity && o.buyer === n.to && o.buyerEmail));

  if (n.kind === "management_invitation") {
    const invitation = s.invitations?.find((i) => i.id === n.entity);
    return Boolean(invitation && n.to === `invite:${invitation.id}` && invitationAvailable(s, invitation, now));
  }
  const p = s.people.find((p) => p.id === n.to);
  if (
    !p ||
    !p.emailVerified ||
    !p.email ||
    (n.category && !may(s, p.id, n.category))
  )
    return false;
  if (n.kind === "event_invitation" && !p.marketing) return false;
  if (n.kind === "booking_offered") {
    const r = s.board.requests.find((r) => r.id === n.entity);
    const session = s.sessions.find((x) => x.id === r?.sessionId);
    if (!r || r.status !== "offered" || r.holdUntil <= now || !session || !bookingPolicy(s, session).tableBookingsEnabled) return false;
  }
  if (
    [
      "payment_acknowledgement",
      "membership_expired",
      "trial_expired",
      "renewal_reminder",
    ].includes(n.kind)
  ) {
    const m = s.memberships.find((m) => m.id === n.entity);
    if (!m || !recipients(s, m.player).includes(n.to)) return false;
  }
  if (n.kind === "booking_request") {
    const r = s.board.requests.find((r) => r.id === n.entity);
    if (!r || r.status !== "offered" || r.holdUntil <= now) return false;
  }
  if (n.kind === "event_invitation") {
    const e = s.events.find((e) => e.id === n.entity);
    if (
      !e ||
      !["published", "in_progress"].includes(e.state) ||
      e.date < localDay(now)
    )
      return false;
  }
  if (n.kind === "result_resolved") {
    const m = s.matches.find((m) => m.id === n.entity);
    if (!m || !m.sides.flat().some((player) => represents(s, n.to, player)))
      return false;
  }
  if (n.kind.startsWith("booking_") && !n.category) {
    const r = s.board.requests.find((r) => r.id === n.entity);
    if (!r || !represents(s, n.to, r.playerId)) return false;
  }
  if (n.kind === "match_review") {
    const m = s.matches.find((m) => m.id === n.entity);
    if (
      !m ||
      m.status !== "awaiting_review" ||
      !m.reviewEligible.some((p) => represents(s, n.to, p))
    )
      return false;
  }
  if (
    n.kind === "expiry_digest" &&
    !s.memberships.some(
      (m) =>
        m.end === n.entity &&
        m.status !== "cancelled" &&
        !s.memberships.some(
          (other) =>
            other.player === m.player &&
            other.status === "active" &&
            other.end > m.end &&
            other.start <= localDay(now),
        ),
    )
  )
    return false;
  if (n.membershipEnd) {
    const m = s.memberships.find((m) => m.id === n.entity);
    if (
      !m ||
      !recipients(s, m.player).includes(n.to) ||
      m.status === "cancelled" ||
      m.end !== n.membershipEnd ||
      s.memberships.some(
        (other) =>
          other.player === m.player &&
          other.status === "active" &&
          other.start <= localDay(now) &&
          other.end > m.end,
      )
    )
      return false;
  }
  return true;
}
export function notificationText(s: ClubState, n: Notice, appUrl: string) {
  const link = new URL(memberAppAddress(s) ?? appUrl);
  link.hash = "club-portal";
  if (n.kind.startsWith("shop_")) {
    const o = s.shop?.orders.find(o => o.id === n.entity); requireValue(o, "Order unavailable.");
    link.hash = new URLSearchParams({ club: s.club, view: "shop" }).toString();
    if (n.kind === "shop_staff") return `${s.name}\n\n${n.subject}\n\nReview through your protected shop workspace: ${link}`;
    return `${o.seller.sellerName}\n\n${n.subject}\n\nOrder ${o.number}: ${o.status}\n${o.lines.map(l => `${l.quantity} × ${l.productName} / ${l.variantName}${l.printedName ? ` / name: ${l.printedName}` : ""}${l.printedNumber ? ` / number: ${l.printedNumber}` : ""} / EUR ${((l.unitPrice + l.printingPrice) / 100).toFixed(2)} each`).join("\n")}\nTotal EUR ${(o.total / 100).toFixed(2)}\nPayment recorded EUR ${(orderBalance(o).paid / 100).toFixed(2)}\n\n${o.status === "requested" ? "Request received only: stock, contract acceptance and payment are not yet confirmed." : o.seller.collection}${o.deadline > 0 ? `\nPayment arrangements: ${o.seller.paymentInstructions}` : ""}\n\nAccepted terms snapshot:\n${o.seller.terms}\n${o.seller.returns}\nSeller contact: ${o.seller.email} / ${o.seller.phone} / ${o.seller.address}\n\nYour private order: ${link}\nThe portal does not collect or refund money.`;
  }
  if (n.kind === "management_invitation") {
    const invitation = s.invitations?.find((i) => i.id === n.entity);
    requireValue(invitation, "Invitation unavailable.");
    link.hash = new URLSearchParams({ club: s.club, view: "overview", invite: invitation.id }).toString();
    return `${s.name}\n\nYou have been invited to help manage this club with these permissions: ${invitation.permissions.join(", ")}.\n\nCreate or sign in to your own account using this email address, verify it, and explicitly accept: ${link}\n\nExpires ${new Date(invitation.expires).toISOString()}. This link alone grants no access. Contact the club if unexpected.`;
  }
  const details: string[] = [s.name, n.subject];
  if (n.kind === "attendance_digest") {
    const report = attendanceReport(s, n.entity, n.entity);
    details.push(
      `${n.entity}: ${report.total} attendance visits, ${report.unique} unique players.`,
      report.segments
        .map(([status, count]) => `${status}: ${count}`)
        .join("; "),
    );
  }
  if (n.kind === "expiry_digest") {
    const count = s.memberships.filter(
      (m) =>
        m.end === n.entity &&
        m.status !== "cancelled" &&
        !s.memberships.some(
          (other) =>
            other.player === m.player &&
            other.status === "active" &&
            other.start <= localDay(Date.now()) &&
            other.end > m.end,
        ),
    ).length;
    details.push(
      `${n.entity}: ${count} expired membership periods need review. Member details stay in the protected workspace.`,
    );
  }
  const m = s.memberships.find((m) => m.id === n.entity);
  if (
    m &&
    [
      "payment_acknowledgement",
      "membership_expired",
      "trial_expired",
      "renewal_reminder",
    ].includes(n.kind)
  )
    details.push(
      `Player: ${person(s, m.player).name}`,
      `Period: ${m.start} to ${m.end} inclusive`,
      `Type: ${m.snapshot?.name ?? "Trial"}`,
      `Payment status: ${m.payment}`,
      ...(n.kind === "payment_acknowledgement"
        ? [
            `Recorded amount: EUR ${(m.amount / 100).toFixed(2)}. Informal acknowledgement only; not a tax receipt.`,
          ]
        : []),
    );
  const booking = s.board.requests.find((r) => r.id === n.entity);
  const session = s.sessions.find((x) => x.id === booking?.sessionId);
  if (booking && session && !n.category)
    details.push(
      `Player: ${person(s, booking.playerId).name}`,
      booking.tableId
        ? `Table ${booking.tableId}, place ${(booking.place ?? 0) + 1}`
        : "Table not yet allocated (waiting list)",
      `${new Date(session.start).toLocaleString("en-IE", { timeZone: "Europe/Dublin" })} to ${new Date(session.end).toLocaleTimeString("en-IE", { timeZone: "Europe/Dublin" })} (Ireland time)`,
      `Status: ${booking.status}. This is one place for the whole session. Two places share each reservable table. Contact the club about any manually collected fee. Cancellation policy: ${s.settings.cancelHours} hours before the session; otherwise ask a maintainer.`,
    );
  const event = s.events.find((e) => e.id === n.entity);
  if (n.kind === "event_invitation" && event)
    details.push(
      `${event.name} · ${event.date}`,
      ...(event.source ? [event.source] : []),
      "You opted in to event invitations. Change optional event consent in your profile to unsubscribe.",
    );
  details.push(
    `Open your protected club workspace: ${link}`,
    "Payments are handled directly by the club.",
  );
  return details.join("\n\n");
}
function applyRetention(s: ClubState, today: string) {
  if (!s.settings.retentionApproved) return;
  const operational = addCalendarMonths(today, -24),
    financial = addCalendarMonths(today, -84),
    notes = addCalendarMonths(today, -12);
  s.attendance = s.attendance.filter(
    (a) => localDay(Date.parse(a.at)) >= operational,
  );
  const oldSessions = s.sessions
    .filter((x) => x.date < operational)
    .map((x) => x.id);
  s.board.requests = s.board.requests.filter(
    (r) => !oldSessions.includes(r.sessionId),
  );
  for (const id of oldSessions) delete s.board.tables[id];
  s.notices = s.notices.filter(
    (n) =>
      n.created.slice(0, 10) >= operational ||
      ["pending", "sending", "failed"].includes(n.email),
  );
  const periodEnds = new Map(s.memberships.map((m) => [m.id, m.end]));
  const deletedMemberships = s.memberships
    .filter((m) => m.end < financial)
    .map((m) => m.id);
  s.memberships = s.memberships.filter(
    (m) => !deletedMemberships.includes(m.id),
  );
  s.notices = s.notices.filter((n) => !deletedMemberships.includes(n.entity));
  s.payments = s.payments.filter(
    (p) => !deletedMemberships.includes(p.membership),
  );
  const leftPlayers = s.people
    .filter((p) => p.status === "left" && p.leftOn && p.leftOn < notes)
    .map((p) => p.id);
  s.notes = s.notes.filter((n) => !leftPlayers.includes(n.player));
  s.audit = s.audit
    .filter((a) => {
      if (
        !a.changes.memberships &&
        !a.changes.payments &&
        !["membership", "payment"].includes(a.action)
      )
        return a.at.slice(0, 10) >= operational;
      const periods = a.changes.memberships as
        | { before?: Membership[]; after?: Membership[] }
        | undefined;
      const payments = a.changes.payments as
        | {
            before?: { membership: string }[];
            after?: { membership: string }[];
          }
        | undefined;
      const ends = [...(periods?.before ?? []), ...(periods?.after ?? [])].map(
        (m) => m.end,
      );
      for (const payment of [
        ...(payments?.before ?? []),
        ...(payments?.after ?? []),
      ]) {
        const end = periodEnds.get(payment.membership);
        if (end) ends.push(end);
      }
      return (ends.sort().at(-1) ?? a.at.slice(0, 10)) >= financial;
    })
    .map((a) => {
      if (leftPlayers.length && a.changes.notes) {
        const changes = { ...a.changes };
        const delta = changes.notes as {
          before?: { player: string }[];
          after?: { player: string }[];
        };
        changes.notes = {
          before: (delta.before ?? []).filter(
            (n) => !leftPlayers.includes(n.player),
          ),
          after: (delta.after ?? []).filter(
            (n) => !leftPlayers.includes(n.player),
          ),
        };
        return { ...a, changes };
      }
      return a;
    });
  // Published match history, photos and reflections have separate purposes. Do not
  // silently inherit operational retention or delete an identifiable player still referenced.
}
function permitTimetable(s: ClubState, actor: Principal) {
  requireValue(
    may(s, actor.id, "events") || may(s, actor.id, "coach"),
    "Timetable changes need the events or coach permission.",
  );
}
function timetableOf(s: ClubState): Timetable {
  if (!s.timetable) s.timetable = defaultTimetable();
  return s.timetable;
}
function logTimetable(
  s: ClubState,
  id: string,
  actor: Principal,
  now: number,
  summary: string,
  reason: string,
) {
  s.timetableLog = [
    ...(s.timetableLog ?? []),
    { id, at: new Date(now).toISOString(), actor: actor.id, summary, reason },
  ];
}
const whenText = (time: number) =>
  new Date(time).toLocaleString("en-IE", {
    timeZone: "Europe/Dublin",
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
/**
 * Brings dated timetable sessions in line with the timetable, closures and holiday decisions for the next
 * sixty days. Sessions are changed or closed, never deleted; bookings are never moved or cancelled here.
 * Players with active places are notified and the change is listed for staff review.
 */
function reconcileTimetable(s: ClubState, now: number, actorId: string) {
  const tt = timetableOf(s);
  const from = localDay(now);
  const generated = generateSessions(tt, from, addDays(from, 60));
  const generatedIds = new Set(generated.map((g) => g.id));
  const flagBookers = (session: ClubSession, what: string) => {
    const bookers = s.board.requests.filter(
      (r) =>
        r.sessionId === session.id &&
        occupiesPlace(r, now) &&
        !r.playerId.startsWith("partner:"),
    );
    for (const r of bookers)
      notify(s, r.playerId, "booking_changed", r.id, now, `session-changed:${session.id}:${r.id}:${now}`);
    if (bookers.length > 0) {
      session.changedAt = now;
      staffNotice(s, "booking", "booking_review", session.id, now, `booking-review:${session.id}:${now}`);
    }
    return what;
  };
  for (const g of generated) {
    const holidayName = holidayClosed(s, g.date);
    const closure = s.closures.find(
      (c) => c.active && c.start < g.end && c.end > g.start,
    );
    const closedReason = g.cancelledByOverride
      ? "Cancelled for this date"
      : closure
        ? closure.reason
        : holidayName
          ? holidayName
          : undefined;
    const cancelled = closedReason !== undefined;
    const existing = s.sessions.find((x) => x.id === g.id);
    if (!existing) {
      s.sessions.push({
        id: g.id,
        date: g.date,
        label: g.title,
        start: g.start,
        end: g.end,
        capacity: g.capacity,
        tables: g.tables,
        cancelled,
        venue: g.venue,
        source: "timetable",
        closedReason,
      });
      continue;
    }
    if (existing.source !== "timetable") continue;
    const changed =
      existing.start !== g.start ||
      existing.end !== g.end ||
      existing.cancelled !== cancelled ||
      existing.label !== g.title ||
      existing.venue !== g.venue;
    existing.closedReason = closedReason;
    if (!changed) continue;
    Object.assign(existing, {
      start: g.start,
      end: g.end,
      cancelled,
      label: g.title,
      venue: g.venue,
    });
    flagBookers(existing, "changed");
  }
  for (const x of s.sessions) {
    if (
      x.source !== "timetable" ||
      x.cancelled ||
      x.start <= now ||
      generatedIds.has(x.id)
    )
      continue;
    x.cancelled = true;
    x.closedReason = "No longer on the timetable";
    flagBookers(x, "removed");
  }
}

export function tableBookingsAvailable(s: ClubState, session: ClubSession) {
  s = upgradeClubState(s);
  return s.settings.tableBookingsEnabled !== false &&
      !session.cancelled &&
      !s.publicHolidays.some((h) => h.date === session.date && h.decision !== "open") &&
      !s.closures.some((c) => c.active && c.start < session.end && c.end > session.start);
}

function bookingPolicy(s: ClubState, session: ClubSession) {
  // The board-approved waiting offer is one hour. Retain legacy saved policy and
  // already issued deadlines unchanged; only newly issued offers use this rule.
  return { ...s.settings, holdMinutes: OFFER_MINUTES, tableBookingsEnabled: tableBookingsAvailable(s, session) };
}

/** Holiday status for a date: the club decision if there is one; otherwise closed on any Irish public holiday. */
export function holidayClosed(s: ClubState, date: string): string | null {
  const decided = s.publicHolidays.find((h) => h.date === date);
  if (decided) return decided.decision === "open" ? null : decided.name;
  const statutory = (IE_PUBLIC_HOLIDAYS[date.slice(0, 4)] ?? []).find((h) => h.date === date);
  return statutory ? statutory.name : null;
}
function requireBookingOpen(s: ClubState, session: ClubSession) {
  requireValue(s.settings.tableBookingsEnabled !== false, "Table bookings are temporarily paused.");
  requireValue(!session.cancelled, "Session unavailable.");
  requireValue(!holidayClosed(s, session.date), "The club is closed on this public holiday.");
  const closure = s.closures.find((c) => c.active && c.start < session.end && c.end > session.start);
  requireValue(!closure, `Table booking is paused: ${closure?.reason ?? ""}.`);
}

function runJobs(s: ClubState, now: number) {
  const today = localDay(now);
  reconcileTimetable(s, now, "scheduler");
  if (s.shop) { const result = shopTransition(s.shop, { id: "scheduler", email: "", verified: true, system: true }, { id: `shop-expire-${now}`, type: "shop_expire", data: {} }, now, { club: s.club, enabled: featureEnabled(s, "shop"), seller: false, junior: false }); s.shop = result.shop; shopEffects(s, result.events, now, `shop-expire-${now}`); }
  const expiring = s.board.requests.filter(
    (r) => r.status === "offered" && r.holdUntil <= now,
  );
  for (const session of s.sessions)
    s.board = bookingUpdate(
      s.board,
      session,
      { id: "scheduler", players: [], maintainer: false },
      { type: "expire" },
      now,
      bookingPolicy(s, session),
    );
  for (const r of expiring)
    notify(s, r.playerId, "booking_expired", r.id, now, `hold-expired:${r.id}`);
  for (const m of s.matches)
    if (
      m.status === "awaiting_review" &&
      now >= m.deadline &&
      bracketReady(s, m)
    ) {
      m.status = "auto_approved";
      advanceBracket(s, m);
      for (const player of m.sides.flat())
        notify(
          s,
          player,
          "result_resolved",
          m.id,
          now,
          `auto:${m.id}:${m.submitted}`,
        );
    }
  const expired: string[] = [];
  for (const m of s.memberships.filter((m) => m.status !== "cancelled")) {
    const days = Math.round((Date.parse(m.end) - Date.parse(today)) / 86400000);
    if (
      s.memberships.some(
        (other) =>
          other.player === m.player &&
          other.status === "active" &&
          other.start <= today &&
          other.end > m.end,
      )
    )
      continue;
    if (days < 0) {
      expired.push(m.id);
      const kind =
        m.status === "trial" ? "trial_expired" : "membership_expired";
      for (const to of recipients(s, m.player))
        notice(
          s,
          to,
          kind,
          "Your club membership or trial has ended. Sign in for details.",
          m.id,
          now,
          `${kind}:${m.id}:${m.end}:${to}`,
          undefined,
          m.end,
        );
      if (m.status === "trial")
        staffNotice(
          s,
          "membership",
          "trial_follow_up",
          m.id,
          now,
          `trial:${m.id}:${m.end}`,
        );
    } else if (s.settings.reminders.includes(days) && m.start <= today)
      for (const to of recipients(s, m.player))
        notice(
          s,
          to,
          "renewal_reminder",
          "Your club membership is approaching its end date.",
          m.id,
          now,
          `renewal:${m.id}:${m.end}:${days}:${to}`,
          undefined,
          m.end,
        );
  }
  // One summary per expired date/recipient. Each period remains linked for delivery revalidation.
  for (const end of new Set(
    expired.map((id) => s.memberships.find((m) => m.id === id)!.end),
  ))
    staffNotice(
      s,
      "membership",
      "expiry_digest",
      end,
      now,
      `expiry-digest:${end}`,
    );
  const localClock = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Dublin",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(now);
  if (
    s.settings.dailyDigest &&
    localClock >= (s.settings.digestTime ?? "23:00")
  )
    staffNotice(
      s,
      "attendance",
      "attendance_digest",
      today,
      now,
      `attendance-digest:${today}`,
    );
  for (const n of s.notices.filter(
    (n) =>
      n.email === "failed" &&
      (n.attempts >= 5 ||
        (n.firstAttempt && now - n.firstAttempt >= 23 * 3600000)),
  ))
    if (!s.work.some((w) => w.id === `delivery:${n.id}`))
      s.work.push({
        id: `delivery:${n.id}`,
        title: "Email delivery needs manual provider review",
        permission: "communications",
        player: n.to,
        state: "open",
        assignee: "",
        comments: [],
      });
  s.challenges = s.challenges.filter((c) => c.expires > now);
  applyRetention(s, today);
}

export function applyClubCommand(
  original: ClubState,
  actor: Principal,
  command: ClubCommand,
  now = Date.now(),
): ClubState {
  original = upgradeClubState(original);
  requireValue(
    /^[a-zA-Z0-9:_-]{1,128}$/.test(command.id),
    "A safe request identifier is required.",
  );
  if (original.processed.includes(`${actor.id}:${command.id}`)) return original;
  if (!actor.system) {
    const recent = original.audit.filter(
      (a) => a.actor === actor.id && Date.parse(a.at) > now - 600000,
    );
    const limit =
      actor.id === original.owner ||
      (original.grants[actor.id]?.length ?? 0) > 0
        ? 600
        : 100;
    requireValue(
      recent.length < limit,
      "Too many recent changes. Wait before retrying.",
    );
    if (command.type === "child")
      requireValue(
        original.audit.filter(
          (a) =>
            a.actor === actor.id &&
            a.action === "child" &&
            a.at.slice(0, 10) === localDay(now),
        ).length < 10,
        "Ask management before registering more children today.",
      );
  }
  requireValue(
    command.expectedVersion === undefined ||
      command.expectedVersion === original.version,
    "Conflict: refresh before submitting this change.",
  );
  requireValue(
    actor.verified || actor.system,
    "Verify your sign-in email first.",
  );
  const s: ClubState = structuredClone(original);
  // Dated timetable sessions are kept current on every command, so a new club is bookable without waiting for the daily job.
  reconcileTimetable(s, now, actor.id);
  const d = command.data;
  const id = command.id;
  const permit = (permission: Permission) =>
    requireValue(
      may(s, actor.id, permission),
      `${permission} permission is required.`,
    );
  const own = (player: string) =>
    requireValue(
      represents(s, actor.id, player),
      "Select yourself or an actively linked child.",
    );
  const auditBefore = structuredClone(s);
  if (!command.type.startsWith("shop_") && !["join", "subscribe", "jobs", "accept_invitation", "claim_record"].includes(command.type))
    person(s, actor.id);
  switch (command.type) {
    case "feature_settings": {
      permit("access");
      const feature = text(d, "feature") as ClubFeature;
      requireValue(clubFeatures.includes(feature) && typeof d.enabled === "boolean", "Choose a valid feature and availability.");
      s.settings.features = { ...s.settings.features, [feature]: d.enabled };
      break;
    }
    case "member_app_settings": {
      permit("access");
      const address = text(d, "url", 500);
      let url: URL;
      try { url = new URL(address); } catch { throw new Error("Use an HTTPS app address."); }
      requireValue(url.protocol === "https:" && !url.username && !url.password && !url.search && !url.hash && url.pathname === "/", "Use an HTTPS app origin without credentials, path or query.");
      requireValue(typeof d.ready === "boolean", "Confirm app readiness explicitly.");
      s.settings.memberAppUrl = url.origin;
      s.settings.memberAppReady = d.ready;
      break;
    }
    case "invite_manager": {
      permit("access");
      const email = nonempty(d, "email", 254).toLowerCase();
      requireValue(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), "Enter a valid invitation email.");
      const selected = [...new Set(list(d, "permissions"))];
      requireValue(selected.length > 0 && selected.every((p) => permissions.includes(p as Permission)), "Select valid management permissions.");
      s.invitations ??= [];
      requireValue(!s.invitations.some((i) => i.email === email && invitationAvailable(s, i, now)), "A pending invitation already exists for this email. Revoke it before replacing it.");
      requireValue(s.invitations.filter((i) => i.created > now - 86400000).length < 20, "Daily invitation limit reached.");
      s.invitations.push({ id, email, permissions: selected as Permission[], issuer: actor.id, created: now, expires: now + 7 * 86400000, status: "pending" });
      notice(s, `invite:${id}`, "management_invitation", "Invitation to help manage your table tennis club", id, now, `management-invite:${id}`);
      break;
    }
    case "revoke_invitation": {
      permit("access");
      const invitation = s.invitations?.find((i) => i.id === d.invitation);
      requireValue(invitation?.status === "pending", "Pending invitation not found.");
      invitation.status = "revoked";
      break;
    }
    case "accept_invitation": {
      const invitation = s.invitations?.find((i) => i.id === d.invitation);
      requireValue(invitation && invitationAvailable(s, invitation, now), "Invitation expired, used, revoked or issuer no longer authorized.");
      requireValue((actor.emailVerified ?? actor.verified) && actor.email && actor.email.toLowerCase() === invitation.email, "Sign in with the invitation's verified email address.");
      requireValue(actor.id !== s.owner, "The platform owner cannot be changed here.");
      requireValue(d.adult === true && d.consent === true && s.settings.privacy && s.settings.policy, "Adult acceptance and the published club privacy policy are required.");
      let target = s.people.find((p) => p.id === actor.id);
      requireValue(!target?.junior && target?.status !== "left", "Management access requires an eligible adult.");
      if (!target) {
        target = { id: actor.id, ...namePartsFrom(d), email: actor.email, emailVerified: true, mobile: "", junior: false, guardians: [], status: "pending", marketing: false, accountLinked: true, consentAt: new Date(now).toISOString(), consentBy: actor.id };
        s.people.push(target);
      }
      target.email = actor.email;
      target.emailVerified = true;
      target.accountLinked = true;
      s.grants[actor.id] = [...invitation.permissions];
      invitation.status = "accepted";
      invitation.acceptedBy = actor.id;
      break;
    }
    case "contacts": {
      const target = person(s, text(d, "player"));
      if (!may(s, actor.id, "membership")) own(target.id);
      requireValue(Array.isArray(d.contacts) && d.contacts.length <= 5, "Use up to five alternate contacts.");
      const contacts = d.contacts.map((item: unknown) => {
        requireValue(item && typeof item === "object" && !Array.isArray(item), "Invalid contact.");
        const row = item as Record<string, unknown>;
        const key = nonempty(row, "id", 80), label = nonempty(row, "label", 80), kind = text(row, "kind"), value = nonempty(row, "value", 254);
        requireValue(!["email", "mobile"].includes(key) && /^[a-zA-Z0-9:_-]+$/.test(key), "Use a distinct contact identifier.");
        requireValue(kind === "email" ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) : kind === "mobile" && /^\+[1-9]\d{6,14}$/.test(value), "Use a valid email or international mobile (+ country code).");
        return { id: key, label, kind: kind as "email" | "mobile", value };
      });
      requireValue(new Set(contacts.map((c) => c.id)).size === contacts.length, "Duplicate contact identifiers.");
      const primary = text(d, "primary");
      requireValue(primary === "email" ? Boolean(target.email) : primary === "mobile" ? Boolean(target.mobile) : contacts.some((c) => c.id === primary), "Select an available primary contact.");
      target.alternateContacts = contacts;
      target.primaryContact = primary;
      break;
    }
    case "join": {
      requireValue(featureEnabled(s, "applications"), "Club applications are temporarily paused. Contact management.");
      const existing = s.people.find((p) => p.id === actor.id);
      requireValue(
        !existing || existing.status === "subscriber",
        "You already have a club profile.",
      );
      requireValue(
        d.consent === true,
        "Tick \"I accept the published club application/privacy policy\" to apply.",
      );
      requireValue(
        s.settings.privacy && s.settings.policy,
        "The club has not published its privacy information yet. Applications open once it has.",
      );
      requireValue(
        d.adult === true,
        "An adult must register themselves or act as guardian; juniors use a guardian account.",
      );
      const application: Person = {
        id: actor.id,
        ...namePartsFrom(d),
        email: actor.email,
        emailVerified:
          actor.emailVerified ?? (actor.verified && Boolean(actor.email)),
        mobile: mobileFrom(d),
        dateOfBirth: dateOfBirthFrom(d, false, false) || undefined,
        junior: false,
        guardians: [],
        status: "pending",
        marketing: d.marketing === true,
        consentAt: new Date(now).toISOString(),
        consentBy: actor.id,
        accountLinked: true,
      };
      if (existing) Object.assign(existing, application);
      else s.people.push(application);
      s.work.push({
        id,
        player: actor.id,
        title: "New club application",
        state: "open",
        assignee: "",
        comments: [],
      });
      break;
    }
    case "invite_claim": {
      permit("membership");
      const target = person(s, text(d, "player"));
      requireValue(!target.junior, "Junior records are managed through a guardian account.");
      requireValue(!target.email && !target.accountLinked, "This record already has a login.");
      requireValue(target.id !== s.owner && !s.grants[target.id]?.length, "Privileged records require management-assisted account linking.");
      requireValue(Boolean(target.recordEmail), "Add the person's email address to the record first.");
      s.claims ??= [];
      requireValue(
        !s.claims.some((c) => c.player === target.id && c.status === "pending" && c.expires > now),
        "A claim invitation is already pending for this record. Revoke it before sending another.",
      );
      requireValue(s.claims.filter((c) => c.created > now - 86400000).length < 20, "Daily invitation limit reached.");
      s.claims.push({ id, player: target.id, email: target.recordEmail as string, issuer: actor.id, created: now, expires: now + 14 * 86400000, status: "pending" });
      break;
    }
    case "revoke_claim": {
      permit("membership");
      const claim = s.claims?.find((c) => c.id === d.claim);
      requireValue(claim?.status === "pending", "Pending claim invitation not found.");
      claim.status = "revoked";
      break;
    }
    case "claim_record": {
      const claim = s.claims?.find((c) => c.id === d.claim);
      requireValue(claim && claim.status === "pending" && claim.expires > now, "This claim invitation has expired, been revoked or been used.");
      requireValue((actor.emailVerified ?? actor.verified) && actor.email.toLowerCase() === claim.email, "Sign in with the verified email address this invitation was sent to.");
      requireValue(actor.id !== s.owner, "The platform owner cannot be linked this way.");
      requireValue(d.adult === true && d.consent === true && s.settings.privacy && s.settings.policy, "Adult acceptance and the published club privacy policy are required to claim this record.");
      const target = s.people.find((p) => p.id === claim.player);
      requireValue(target && !target.junior && !target.email && !target.accountLinked, "This record is already linked to an account.");
      requireValue(may(s, claim.issuer, "membership") && target.recordEmail === claim.email, "This invitation is no longer authorized. Ask management for a new invitation.");
      requireValue(target.id !== s.owner && !s.grants[target.id]?.length, "Privileged records require management-assisted account linking.");
      requireValue(!s.people.some((p) => p.id === actor.id), "Your account already has a club record. Ask management to merge the two records.");
      // Move operational references; historical authors, audit actors and free text stay unchanged.
      const from = claim.player, to = actor.id;
      const replace = (value: string) => value === from ? to : value;
      target.id = to;
      s.people.forEach((p) => { p.guardians = p.guardians.map(replace); });
      s.memberships.forEach((m) => { m.player = replace(m.player); });
      s.board.requests.forEach((r) => { r.playerId = replace(r.playerId); r.requesterId = replace(r.requesterId); });
      s.attendance.forEach((a) => { a.player = replace(a.player); });
      s.absences.forEach((a) => { a.player = replace(a.player); });
      s.events.forEach((e) => { e.teams = e.teams.map((team) => team.map(replace)); e.delegates = e.delegates.map(replace); });
      s.matches.forEach((m) => { m.sides = m.sides.map((side) => side.map(replace)); m.reviewEligible = m.reviewEligible.map(replace); });
      s.reflections.forEach((r) => { r.player = replace(r.player); });
      s.notes.forEach((n) => { n.player = replace(n.player); });
      s.assessments.forEach((a) => { a.player = replace(a.player); });
      s.notices.forEach((n) => { n.to = replace(n.to); });
      s.work.forEach((w) => { w.player = replace(w.player); });
      const linked = s.people.find((p) => p.id === to) as Person;
      linked.email = actor.email.toLowerCase();
      linked.emailVerified = true;
      linked.accountLinked = true;
      delete linked.recordEmail;
      const used = s.claims?.find((c) => c.id === d.claim) as RecordClaim;
      used.status = "accepted";
      used.player = to;
      used.acceptedBy = to;
      break;
    }
    case "read_notice": {
      const notice = s.notices.find((n) => n.id === d.notice);
      requireValue(notice && notice.to === actor.id, "Message not found.");
      notice.readAt ??= new Date(now).toISOString();
      break;
    }
    case "subscribe": {
      const subscribed = d.marketing === true;
      if (subscribed)
        requireValue(
          d.consent === true &&
            s.settings.privacy &&
            s.settings.policy &&
            (actor.emailVerified ?? (actor.verified && Boolean(actor.email))),
          "Published privacy information, verified email and explicit event consent are required.",
        );
      const existing = s.people.find((p) => p.id === actor.id);
      if (existing) {
        requireValue(
          !existing.junior,
          "Event subscriptions are adult-managed.",
        );
        existing.marketing = subscribed;
      } else {
        requireValue(subscribed, "No event subscription exists.");
        s.people.push({
          id: actor.id,
          ...namePartsFrom(d),
          email: actor.email,
          emailVerified: true,
          mobile: "",
          junior: false,
          guardians: [],
          status: "subscriber",
          marketing: true,
          accountLinked: true,
        });
      }
      break;
    }
    case "profile": {
      const p = person(s, text(d, "player"));
      if (!may(s, actor.id, "membership")) own(p.id);
      Object.assign(p, namePartsFrom(d));
      p.mobile = mobileFrom(d);
      p.dateOfBirth = dateOfBirthFrom(d, p.junior, p.junior) || undefined;
      if (p.id === actor.id) {
        p.accountLinked = true;
        p.email = actor.email;
        p.emailVerified =
          actor.emailVerified ?? (actor.verified && Boolean(actor.email));
        p.marketing = d.marketing === true;
      }
      reconcileContactPreference(p);
      break;
    }
    case "person": {
      permit("membership");
      const existing = s.people.find((p) => p.id === d.player);
      requireValue(!d.player || existing, "Player not found in this club.");
      requireValue(
        existing || !s.people.some((p) => p.id === id),
        "Player identifier already exists. Use a new request or edit that player.",
      );
      const junior = d.junior === true;
      const guardians = list(d, "guardians");
      requireValue(
        junior || guardians.length === 0,
        "An adult cannot have guardian links.",
      );
      requireValue(
        !existing ||
          existing.junior === junior ||
          !(
            existing.id === s.owner ||
            existing.accountLinked ||
            existing.emailVerified ||
            s.grants[existing.id]?.length ||
            s.people.some((p) => p.guardians.includes(existing.id))
          ),
        "A linked account, owner or responsible guardian cannot change junior/adult classification through this editor.",
      );
      for (const g of guardians)
        requireValue(
          g !== (existing?.id ?? id) &&
            !person(s, g).junior &&
            person(s, g).status !== "left",
          "A guardian must be a different active adult.",
        );
      requireValue(
        !junior || guardians.length > 0,
        "A junior requires a responsible guardian.",
      );
      const recordEmail = (optionalText(d, "recordEmail", 254) ?? "").trim().toLowerCase();
      requireValue(!recordEmail || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recordEmail), "Enter a valid email address, or leave it blank.");
      const nameParts = namePartsFrom(d);
      const record: Person = {
        id: existing?.id ?? id,
        ...nameParts,
        email: existing?.email ?? "",
        emailVerified: existing?.emailVerified ?? false,
        mobile: mobileFrom(d),
        dateOfBirth: dateOfBirthFrom(d, junior, junior) || undefined,
        junior,
        guardians,
        status: d.guest === true ? "guest" : "player",
        marketing: existing?.marketing ?? false,
        accountLinked:
          existing?.accountLinked ?? existing?.emailVerified ?? false,
        recordEmail: existing?.email ? undefined : recordEmail || undefined,
      };
      if (existing) Object.assign(existing, record);
      else s.people.push(record);
      reconcileContactPreference(existing ?? record);
      delete (existing ?? record).leftOn;
      break;
    }
    case "guest": {
      requireValue(
        !s.people.some((p) => p.id === id),
        "Player identifier already exists.",
      );
      const event =
        typeof d.event === "string" && d.event ? eventFor(s, d.event) : null;
      requireValue(
        may(s, actor.id, "coach") ||
          may(s, actor.id, "events") ||
          (event && organizer(s, actor.id, event)),
        "Organizer access required.",
      );
      s.people.push({
        id,
        ...namePartsFrom(d),
        email: "",
        emailVerified: false,
        mobile: "",
        junior: false,
        guardians: [],
        status: "guest",
        marketing: false,
      });
      break;
    }
    case "child": {
      requireValue(featureEnabled(s, "applications") || may(s, actor.id, "membership"), "Club applications are temporarily paused. Contact management.");
      requireValue(
        !s.people.some((p) => p.id === id),
        "Player identifier already exists.",
      );
      const parent = person(s, actor.id);
      requireValue(
        !parent.junior,
        "A responsible adult must register a junior.",
      );
      requireValue(
        !["left", "subscriber"].includes(parent.status),
        "Apply to join the club before registering a child.",
      );
      const childBirth = dateOfBirthFrom(d, true, true);
      requireValue(
        d.consent === true &&
          s.settings.privacy &&
          s.settings.safeguarding &&
          s.settings.policy,
        "Guardian consent and configured club safeguarding information are required.",
      );
      s.people.push({
        id,
        ...namePartsFrom(d),
        email: "",
        emailVerified: false,
        mobile: "",
        dateOfBirth: childBirth,
        junior: true,
        guardians: [actor.id],
        status: "pending",
        marketing: false,
        consentAt: new Date(now).toISOString(),
        consentBy: actor.id,
      });
      break;
    }
    case "claim_profile": {
      permit("membership");
      const source = person(s, text(d, "source")),
        target = person(s, text(d, "target"));
      nonempty(d, "reason", 500);
      requireValue(
        source.id !== target.id &&
          source.junior === target.junior &&
          !source.emailVerified &&
          !source.accountLinked &&
          source.id !== s.owner &&
          !s.grants[source.id]?.length &&
          (target.emailVerified || target.accountLinked),
        "Select an unclaimed offline profile and a verified account with the same junior/adult classification.",
      );
      requireValue(
        !s.memberships.some(
          (a) =>
            a.player === source.id &&
            a.status === "active" &&
            s.memberships.some(
              (b) =>
                b.player === target.id &&
                b.status === "active" &&
                a.start <= b.end &&
                b.start <= a.end,
            ),
        ),
        "Resolve overlapping membership periods before linking profiles.",
      );
      for (const session of s.sessions)
        requireValue(
          s.board.requests.filter(
            (r) =>
              r.sessionId === session.id &&
              [source.id, target.id].includes(r.playerId) &&
              occupiesPlace(r, now),
          ).length <= 1,
          "Resolve duplicate session places before linking profiles.",
        );
      for (const e of s.events)
        requireValue(
          !(
            e.teams.flat().includes(source.id) &&
            e.teams.flat().includes(target.id)
          ),
          "Resolve duplicate tournament entries before linking profiles.",
        );
      requireValue(
        !s.matches.some(
          (m) =>
            m.sides.flat().includes(source.id) &&
            m.sides.flat().includes(target.id),
        ),
        "Resolve matches containing both profiles before linking identities.",
      );
      const replace = (id: string) => (id === source.id ? target.id : id);
      const contacts = [...(target.alternateContacts ?? [])];
      for (const contact of source.alternateContacts ?? []) {
        const duplicate = contacts.find((existing) => existing.id === contact.id);
        requireValue(!duplicate || (duplicate.kind === contact.kind && duplicate.label === contact.label && duplicate.value === contact.value), "Resolve conflicting alternate contact identifiers before linking profiles.");
        if (!duplicate) contacts.push(contact);
      }
      requireValue(contacts.length <= 5, "Resolve alternate contacts to at most five before linking profiles.");
      if (source.alternateContacts || target.alternateContacts) target.alternateContacts = contacts;
      if (!target.primaryContact && source.alternateContacts?.some((contact) => contact.id === source.primaryContact)) target.primaryContact = source.primaryContact;
      reconcileContactPreference(target);
      target.name = source.name;
      target.status = source.status;
      target.accountLinked = true;
      target.trialStartedAt = [source.trialStartedAt, target.trialStartedAt]
        .filter((v): v is string => Boolean(v))
        .sort()[0];
      if (target.status === "left")
        target.leftOn = source.leftOn ?? target.leftOn;
      else delete target.leftOn;
      target.guardians = [
        ...new Set([...source.guardians, ...target.guardians]),
      ].map(replace);
      s.people.forEach(
        (p) => (p.guardians = [...new Set(p.guardians.map(replace))]),
      );
      s.memberships.forEach((m) => (m.player = replace(m.player)));
      s.board.requests.forEach((r) => {
        r.playerId = replace(r.playerId);
        r.requesterId = replace(r.requesterId);
      });
      s.attendance.forEach((a) => (a.player = replace(a.player)));
      const attended = new Set<string>();
      for (const a of s.attendance)
        if (!a.corrected) {
          const key = `${a.session}:${a.player}`;
          if (attended.has(key)) {
            a.corrected = true;
            a.reason =
              "Duplicate attendance resolved during verified profile linking";
          } else attended.add(key);
        }
      s.absences.forEach((a) => (a.player = replace(a.player)));
      s.events.forEach((e) => {
        e.teams = e.teams.map((t) => t.map(replace));
        e.delegates = e.delegates.map(replace);
      });
      s.matches.forEach((m) => {
        m.sides = m.sides.map((t) => t.map(replace));
        m.reviewEligible = m.reviewEligible.map(replace);
      });
      s.reflections.forEach((r) => (r.player = replace(r.player)));
      s.notes.forEach((n) => (n.player = replace(n.player)));
      s.assessments.forEach((a) => (a.player = replace(a.player)));
      s.notices.forEach((n) => (n.to = replace(n.to)));
      s.work.forEach((w) => (w.player = replace(w.player)));
      s.people = s.people.filter((p) => p.id !== source.id);
      break;
    }
    case "grant": {
      permit("access");
      const target = person(s, text(d, "player"));
      requireValue(
        target.id !== s.owner,
        "The platform owner cannot be changed here.",
      );
      const grants = list(d, "permissions");
      requireValue(
        grants.every((p) => permissions.includes(p as Permission)),
        "Unknown permission.",
      );
      requireValue(
        !target.junior,
        "Management access requires an adult account.",
      );
      s.grants[target.id] = grants as Permission[];
      break;
    }
    case "leave": {
      permit("membership");
      const target = person(s, text(d, "player"));
      requireValue(target.id !== s.owner, "Owner cannot be removed here.");
      nonempty(d, "reason", 500);
      target.status = "left";
      target.leftOn = localDay(now);
      s.grants[target.id] = [];
      break;
    }
    case "plan": {
      permit("membership");
      const plan: Plan = {
        id: typeof d.plan === "string" && d.plan ? d.plan : id,
        name: nonempty(d, "name"),
        months: number(d, "months", 1, 120),
        price: number(d, "price", 0, 10000000),
        entitlement: text(d, "entitlement"),
        active: d.active !== false,
      };
      const old = s.plans.find((p) => p.id === plan.id);
      requireValue(
        d.plan || !old,
        "Membership type identifier already exists.",
      );
      requireValue(
        !d.plan || old,
        "Membership type not found. Refresh before editing it.",
      );
      if (old) Object.assign(old, plan);
      else s.plans.push(plan);
      break;
    }
    case "membership": {
      permit("membership");
      const player = text(d, "player");
      person(s, player);
      const old = d.membership
        ? s.memberships.find((m) => m.id === d.membership)
        : undefined;
      requireValue(
        old || !s.memberships.some((m) => m.id === id),
        "Membership period identifier already exists.",
      );
      requireValue(
        !d.membership || old,
        "Membership not found. Refresh before correcting it.",
      );
      const renewal = d.renewalOf
        ? s.memberships.find((m) => m.id === d.renewalOf)
        : undefined;
      requireValue(
        !d.renewalOf || (renewal && !old && renewal.player === player),
        "Renewal must create a new period for the same player.",
      );
      const plan = s.plans.find((p) => p.id === d.plan);
      const correctingTrial = Boolean(
        old &&
          old.snapshot === null &&
          old.plan === "" &&
          !d.plan &&
          ["trial", "cancelled"].includes(String(d.status)),
      );
      requireValue(
        correctingTrial || (plan && (plan.active || old?.plan === plan.id)),
        "Choose an active membership type.",
      );
      const start = date(d, "start"),
        end = date(d, "end");
      requireValue(end >= start, "End date must follow start date.");
      requireValue(text(d, "reference", 500).trim() !== "", "Add the person who received the payment or other details.");
      if (renewal)
        requireValue(
          start > renewal.end,
          "A renewal must start after the preceding period ends.",
        );
      requireValue(
        ["active", "trial", "cancelled"].includes(String(d.status)) &&
          ["unpaid", "partial", "paid", "waived"].includes(String(d.payment)),
        "Invalid membership/payment status.",
      );
      requireValue(
        d.status !== "active" ||
          !s.memberships.some(
            (m) =>
              m.id !== old?.id &&
              m.player === player &&
              m.status === "active" &&
              start <= m.end &&
              m.start <= end,
          ),
        "This active membership would overlap another period. Correct the existing period or choose non-overlapping dates.",
      );
      const amount = number(d, "amount", 0, 10000000);
      const record: Membership = {
        id:
          typeof d.membership === "string" && d.membership ? d.membership : id,
        player,
        plan: plan?.id ?? "",
        snapshot:
          old && old.plan === (plan?.id ?? "")
            ? structuredClone(old.snapshot)
            : plan
              ? structuredClone(plan)
              : null,
        start,
        end,
        status: d.status as Membership["status"],
        payment: d.payment as Membership["payment"],
        amount,
        receivedOn: amount > 0 || d.receivedOn ? date(d, "receivedOn") : "",
        reference: text(d, "reference", 500),
        ...(renewal
          ? { renewalOf: renewal.id }
          : old?.renewalOf
            ? { renewalOf: old.renewalOf }
            : {}),
      };
      requireValue(
        record.amount >=
          s.payments
            .filter((p) => p.membership === record.id)
            .reduce((sum, p) => sum + p.amount, 0),
        "Correct the individual payment records before reducing the received total below them.",
      );
      if (old) {
        requireValue(
          old.player === player,
          "Cannot transfer a membership to another player.",
        );
        Object.assign(old, record);
      } else s.memberships.push(record);
      if (record.status !== "cancelled") {
        person(s, player).status = "player";
        delete person(s, player).leftOn;
      }
      if (record.status === "trial")
        person(s, player).trialStartedAt ??= record.start;
      if (d.acknowledge === true)
        notify(
          s,
          player,
          "payment_acknowledgement",
          record.id,
          now,
          `receipt:${id}`,
          "Membership updated — informal acknowledgement, not a tax receipt.",
        );
      break;
    }
    case "trial": {
      requireValue(featureEnabled(s, "applications") || may(s, actor.id, "membership"), "Club applications are temporarily paused. Contact management.");
      const player = text(d, "player");
      own(player);
      requireValue(
        person(s, player).status !== "left" &&
          !person(s, player).trialStartedAt &&
          !s.memberships.some(
            (m) =>
              m.player === player &&
              (m.status === "active" ||
                m.status === "trial" ||
                (m.plan === "" && m.snapshot === null)),
          ),
        "A fresh trial is not available. Ask management to resolve membership or extend the existing trial.",
      );
      const start = localDay(now);
      person(s, player).status = "player";
      person(s, player).trialStartedAt = start;
      const end = new Date(
        Date.parse(addCalendarMonths(start, s.settings.trialMonths)) - 86400000,
      )
        .toISOString()
        .slice(0, 10);
      s.memberships.push({
        id,
        player,
        plan: "",
        snapshot: null,
        start,
        end,
        status: "trial",
        payment: "unpaid",
        amount: 0,
        receivedOn: "",
        reference: "Self-registered trial",
      });
      break;
    }
    case "extend_trial": {
      permit("membership");
      const trial = s.memberships.find(
        (m) => m.id === d.membership && m.status === "trial",
      );
      requireValue(trial, "Trial not found.");
      const end = date(d, "end");
      requireValue(
        end > trial.end,
        "An extension must end after the current trial.",
      );
      nonempty(d, "reason", 500);
      trial.end = end;
      break;
    }
    case "payment": {
      permit("membership");
      const membership = s.memberships.find((m) => m.id === d.membership);
      requireValue(membership, "Membership not found.");
      const previous = s.payments.find((p) => p.id === d.paymentId);
      requireValue(
        !d.paymentId || previous,
        "Payment not found. Refresh before correcting it.",
      );
      requireValue(
        !previous || previous.membership === membership.id,
        "Cannot transfer a payment to another membership.",
      );
      const amount = number(d, "amount", 0, 10000000);
      requireValue(
        ["unpaid", "partial", "paid", "waived"].includes(String(d.status)),
        "Choose payment status.",
      );
      const value = {
        id: previous?.id ?? id,
        membership: membership.id,
        amount,
        date: date(d, "date"),
        method: text(d, "method", 60),
        reference: text(d, "reference", 500),
        recordedBy: actor.id,
      };
      membership.amount += amount - (previous?.amount ?? 0);
      requireValue(
        membership.amount >= 0,
        "Payment correction would make the received total negative.",
      );
      membership.payment = d.status as Membership["payment"];
      membership.receivedOn = value.date;
      if (previous) Object.assign(previous, value);
      else s.payments.push(value);
      if (d.acknowledge === true)
        notify(
          s,
          membership.player,
          "payment_acknowledgement",
          membership.id,
          now,
          `payment:${id}`,
          "External payment recorded — informal acknowledgement only.",
        );
      break;
    }
    case "programme": {
      permit("events");
      const occurrences = d.occurrences as Record<string, unknown>[];
      requireValue(
        Array.isArray(occurrences) &&
          occurrences.length > 0 &&
          occurrences.length <= 60,
        "Use one to sixty dated occurrences.",
      );
      // Each occurrence is applied as a session command, which bumps the version itself.
      // The programme is one command, so restore the starting version; the outer command bumps it once.
      const startVersion = s.version;
      for (const [i, occurrence] of occurrences.entries())
        Object.assign(
          s,
          applyClubCommand(
            s,
            actor,
            { id: `${id}:${i}`, type: "session", data: occurrence },
            now,
          ),
        );
      s.version = startVersion;
      break;
    }
    case "session": {
      permit("events");
      const start = Date.parse(text(d, "start", 40)),
        end = Date.parse(text(d, "end", 40));
      requireValue(
        Number.isFinite(start) && end > start && end - start <= 86400000,
        "Use valid session times within one day.",
      );
      const sessionId =
        typeof d.session === "string" && d.session ? d.session : id;
      const existing = s.sessions.find((x) => x.id === sessionId);
      requireValue(
        !existing ||
          !s.board.requests.some(
            (r) => r.sessionId === sessionId && occupiesPlace(r, now),
          ),
        "Resolve existing bookings before changing a session.",
      );
      const value: ClubSession = {
        id: sessionId,
        date: localDay(start),
        start,
        end,
        label: nonempty(d, "name"),
        capacity: number(d, "capacity", 1, 1000),
        tables: number(d, "tables", 1, 100),
        cancelled: false,
      };
      const tableIds =
        Array.isArray(d.tableIds) && d.tableIds.length
          ? [...new Set(d.tableIds as number[])]
          : Array.from({ length: value.tables }, (_, i) => i + 1);
      requireValue(
        tableIds.every((t) => Number.isInteger(t) && t >= 1 && t <= 100) &&
          value.capacity <= tableIds.length * 4,
        "Use valid table IDs and no more than four players per table.",
      );
      value.tables = tableIds.length;
      requireValue(
        !s.closures.some((c) => c.active && c.start < end && c.end > start),
        "The hall is closed during these times.",
      );
      requireValue(
        !s.sessions.some(
          (x) =>
            x.id !== sessionId &&
            !x.cancelled &&
            x.start < end &&
            x.end > start &&
            s.board.tables[x.id]?.some((t) => tableIds.includes(t.id)),
        ),
        "Session overlaps an existing table allocation. Resolve the resource conflict first.",
      );
      if (existing) Object.assign(existing, value);
      else s.sessions.push(value);
      s.board.tables[sessionId] = tableIds.map((id) => ({
        id,
        use: "reservable" as TableUse,
      }));
      break;
    }
    case "timetable_weekly": {
      permitTimetable(s, actor);
      const reason = nonempty(d, "reason", 500);
      const tt = timetableOf(s);
      const day = number(d, "day", 0, 6);
      const start = text(d, "start", 5);
      const end = text(d, "end", 5);
      requireValue(
        isClock(start) && isClock(end) && end > start,
        "Use start and end times as HH:MM, with the end after the start.",
      );
      const from = text(d, "from", 10);
      requireValue(isIsoDate(from), "Use an effective date as YYYY-MM-DD.");
      const until = typeof d.until === "string" && d.until ? d.until : null;
      requireValue(
        until === null || (isIsoDate(until) && until >= from),
        "Use an end date on or after the effective date.",
      );
      const definition: WeeklyDefinition = {
        id: typeof d.weekly === "string" && d.weekly ? d.weekly : `wk-${id}`,
        day,
        start,
        end,
        title: nonempty(d, "title", 120),
        venue: nonempty(d, "venue", 200),
        audience: nonempty(d, "audience", 200),
        capacity: number(d, "capacity", 1, 1000),
        tables: number(d, "tables", 1, 6),
        from,
        until,
        active: d.active !== false,
      };
      const index = tt.weekly.findIndex((w) => w.id === definition.id);
      const before = index >= 0 ? describeWeekly(tt.weekly[index]) : null;
      if (index >= 0) tt.weekly[index] = definition;
      else tt.weekly.push(definition);
      logTimetable(
        s,
        id,
        actor,
        now,
        `${definition.active ? (index >= 0 ? "Changed" : "Added") : "Removed"}: ${describeWeekly(definition)}, from ${from}${until ? ` until ${until}` : ""}${before ? ` (was ${before})` : ""}.`,
        reason,
      );
      reconcileTimetable(s, now, actor.id);
      break;
    }
    case "timetable_override": {
      permitTimetable(s, actor);
      const reason = nonempty(d, "reason", 500);
      const tt = timetableOf(s);
      const date = text(d, "date", 10);
      requireValue(isIsoDate(date), "Use a date as YYYY-MM-DD.");
      const action = text(d, "action", 10);
      requireValue(
        ["retime", "cancel", "extra"].includes(action),
        "Choose retime, cancel or extra.",
      );
      let override: DateOverride;
      if (action === "extra") {
        const start = text(d, "start", 5);
        const end = text(d, "end", 5);
        requireValue(
          isClock(start) && isClock(end) && end > start,
          "Use start and end times as HH:MM, with the end after the start.",
        );
        const title = nonempty(d, "title", 120);
        const venue = nonempty(d, "venue", 200);
        override = { id: `ov-${id}`, date, action: "extra", weeklyId: null, start, end, title, venue, reason, active: true };
        logTimetable(s, id, actor, now, `${date}: extra session ${title}, ${start}–${end}, ${venue}.`, reason);
      } else {
        const weeklyId = text(d, "weekly", 80);
        const w = tt.weekly.find((x) => x.id === weeklyId && x.active);
        requireValue(w, "Choose an active weekly session.");
        requireValue(weekday(date) === w.day, `${date} is not a ${DAY_NAMES[w.day]}.`);
        if (action === "retime") {
          const start = text(d, "start", 5);
          const end = text(d, "end", 5);
          requireValue(
            isClock(start) && isClock(end) && end > start,
            "Use start and end times as HH:MM, with the end after the start.",
          );
          override = { id: `ov-${id}`, date, action: "retime", weeklyId, start, end, title: null, venue: null, reason, active: true };
          logTimetable(s, id, actor, now, `${date}: ${w.title} moved from ${w.start}–${w.end} to ${start}–${end}.`, reason);
        } else {
          override = { id: `ov-${id}`, date, action: "cancel", weeklyId, start: null, end: null, title: null, venue: null, reason, active: true };
          logTimetable(s, id, actor, now, `${date}: ${w.title} cancelled.`, reason);
        }
      }
      // One change per weekly session and date: the newest replaces the older one.
      for (const o of tt.overrides)
        if (o.active && o.date === date && override.weeklyId !== null && o.weeklyId === override.weeklyId) o.active = false;
      tt.overrides.push(override);
      reconcileTimetable(s, now, actor.id);
      break;
    }
    case "timetable_remove_override": {
      permitTimetable(s, actor);
      const reason = nonempty(d, "reason", 500);
      const tt = timetableOf(s);
      const change = tt.overrides.find((o) => o.id === d.override && o.active);
      requireValue(change, "That change is not active.");
      change.active = false;
      logTimetable(s, id, actor, now, `${change.date}: change removed; back to the timetable.`, reason);
      reconcileTimetable(s, now, actor.id);
      break;
    }
    case "session_reviewed": {
      permit("booking");
      const session = s.sessions.find((x) => x.id === d.session);
      requireValue(session, "Session not found.");
      nonempty(d, "reason", 500);
      session.reviewedAt = now;
      break;
    }
    case "import_holidays": {
      permit("events");
      const year = String(Number(d.year));
      const list = IE_PUBLIC_HOLIDAYS[year];
      requireValue(list !== undefined, "Public holiday data is available for 2026 to 2035.");
      s.publicHolidays = s.publicHolidays ?? [];
      for (const h of list)
        if (!s.publicHolidays.some((x) => x.date === h.date))
          s.publicHolidays.push({ date: h.date, name: h.name, decision: "pending" });
      break;
    }
    case "decide_holiday": {
      permit("events");
      const date = text(d, "date", 10);
      const decision = text(d, "decision", 10);
      requireValue(decision === "closed" || decision === "open", "Choose closed or open.");
      s.publicHolidays = s.publicHolidays ?? [];
      const holiday = s.publicHolidays.find((h) => h.date === date);
      requireValue(holiday !== undefined, "Import the holiday first.");
      holiday.decision = decision;
      holiday.decidedAt = now;
      holiday.decidedBy = actor.id;
      if (decision === "closed") {
        const start = dublinMidnight(date);
        const end = dublinMidnight(addDay(date));
        s.closures = s.closures.filter((c) => c.id !== `holiday-${date}`);
        s.closures.push({ id: `holiday-${date}`, start, end, reason: holiday.name, active: true });
        for (const session of s.sessions.filter((x) => !x.cancelled && x.start < end && x.end > start))
          session.cancelled = true;
      } else {
        s.closures = s.closures.filter((c) => c.id !== `holiday-${date}`);
      }
      logTimetable(s, id, actor, now, `Public holiday ${holiday.name} (${date}): ${decision}.`, "Club decision");
      reconcileTimetable(s, now, actor.id);
      break;
    }
    case "close_hall": {
      permit("events");
      const start = Date.parse(text(d, "start", 40)),
        end = Date.parse(text(d, "end", 40));
      requireValue(
        Number.isFinite(start) && end > start,
        "Use valid closure dates.",
      );
      const reason = nonempty(d, "reason", 500);
      s.closures.push({ id, start, end, reason, active: true });
      logTimetable(s, id, actor, now, `Closed from ${whenText(start)} to ${whenText(end)}: ${reason}.`, reason);
      // Timetable sessions are closed by reconciliation. Manual sessions in the range are closed here.
      for (const session of s.sessions.filter(
        (x) => x.source !== "timetable" && !x.cancelled && x.start < end && x.end > start,
      )) {
        session.cancelled = true;
        session.closedReason = reason;
        session.changedAt = now;
        for (const r of s.board.requests.filter(
          (r) => r.sessionId === session.id && occupiesPlace(r, now) && !r.playerId.startsWith("partner:"),
        ))
          notify(s, r.playerId, "booking_changed", r.id, now, `closure:${id}:${r.id}`);
      }
      reconcileTimetable(s, now, actor.id);
      break;
    }
    case "reopen_hall": {
      permit("events");
      const closure = s.closures.find((c) => c.id === d.closure);
      requireValue(closure, "Closure not found.");
      nonempty(d, "reason", 500);
      closure.active = false;
      logTimetable(s, id, actor, now, `Reopened: closure from ${whenText(closure.start)} to ${whenText(closure.end)} (${closure.reason}) lifted.`, String(d.reason));
      reconcileTimetable(s, now, actor.id);
      break;
    }
    case "cancel_session": {
      permit("events");
      const session = s.sessions.find((x) => x.id === d.session);
      requireValue(session, "Session not found.");
      nonempty(d, "reason", 500);
      session.cancelled = true;
      for (const r of s.board.requests.filter(
        (r) => r.sessionId === session.id && occupiesPlace(r, now),
      )) {
        r.status = "cancelled";
        notify(
          s,
          r.playerId,
          "booking_cancelled",
          r.id,
          now,
          `cancel-session:${id}:${r.id}`,
        );
      }
      break;
    }
    case "booking": {
      const session = s.sessions.find((x) => x.id === d.session);
      requireValue(session && !session.cancelled, "Session unavailable.");
      const action = d.action as Parameters<typeof bookingUpdate>[3];
      requireValue(
        action &&
          typeof action.type === "string" &&
          [
            "request",
            "wait",
            "accept",
            "decline",
            "checkin",
            "cancel",
            "release",
            "table",
            "move",
          ].includes(action.type),
        "Invalid booking action.",
      );
      if (action.type === "request" || action.type === "wait" || action.type === "accept") {
        requireBookingOpen(s, session);

      }
      if (action.type === "request" || action.type === "wait") {
        // Applicants book only after management approves their application.
        const player = s.people.find((p) => p.id === action.playerId);
        requireValue(
          player?.status !== "pending",
          "Your application is waiting for approval. Table bookings open once management approves it.",
        );
        requireValue(
          player?.status !== "left",
          "This player is no longer part of the club, so table bookings are not available.",
        );
        const together = (action as { togetherWith?: string | null }).togetherWith;
        const second = together ? s.people.find((p) => p.id === together) : undefined;
        requireValue(second?.status !== "pending" && second?.status !== "left" || !together, "That family member\u2019s application is not approved yet, so they cannot be booked on the same table.");
      }
      if (action.type === "request") {
        action.id = id;
        person(s, action.playerId);
        requireValue(
          s.board.requests.filter(
            (r) => r.sessionId === session.id && occupiesPlace(r, now),
          ).length < session.capacity,
          "Session capacity reached.",
        );
      }
      const before = s.board.requests.find(
        (r) => "id" in action && r.id === action.id,
      );
      const previous = new Map(s.board.requests.map((r) => [r.id, r.status]));
      s.board = bookingUpdate(
        s.board,
        session,
        {
          id: actor.id,
          players: s.people
            .filter((p) => represents(s, actor.id, p.id))
            .map((p) => p.id),
          maintainer: may(s, actor.id, "booking"),
        },
        action,
        now,
        bookingPolicy(s, session),
      );
      // Notify each player whose place changed status, including the offer sent to the next waiting player.
      for (const r of s.board.requests) {
        if (r.sessionId !== session.id || previous.get(r.id) === r.status) continue;
        if (r.playerId.startsWith("partner:")) continue;
        notify(s, r.playerId, `booking_${r.status}`, r.id, now, `booking:${id}:${r.id}:${r.status}`);
      }
      if (!before && action.type === "request")
        staffNotice(s, "booking", "booking_request", action.id, now, `booking-request:${id}`);
      break;
    }
    case "reschedule_booking": {
      permit("booking");
      const original = s.board.requests.find((r) => r.id === d.booking);
      requireValue(
        original && occupiesPlace(original, now),
        "Choose an active booking.",
      );
      const target = s.sessions.find((x) => x.id === d.session && !x.cancelled);
      requireValue(target, "New session unavailable.");
      requireBookingOpen(s, target);
      requireValue(
        target.id !== original.sessionId,
        "Use Move for another place in the same session.",
      );
      nonempty(d, "reason", 500);
      requireValue(
        s.board.requests.filter(
          (r) => r.sessionId === target.id && occupiesPlace(r, now),
        ).length < target.capacity,
        "New session is full.",
      );
      s.board = bookingUpdate(
        s.board,
        target,
        { id: actor.id, players: [original.playerId], maintainer: true },
        {
          type: "request",
          id,
          playerId: original.playerId,
          tableId: number(d, "table", 1, 100),
          place: number(d, "place", 1, 2) - 1,
        },
        now,
        bookingPolicy(s, target),
      );
      s.board.requests.find((r) => r.id === original.id)!.status = "cancelled";
      notify(
        s,
        original.playerId,
        "booking_rescheduled",
        id,
        now,
        `reschedule:${id}`,
      );
      break;
    }
    case "checkin": {
      const player = text(d, "player");
      const event =
        typeof d.event === "string" && d.event ? eventFor(s, d.event) : null;
      const delegated = Boolean(event && organizer(s, actor.id, event));
      const manual = may(s, actor.id, "attendance") || delegated;
      if (delegated && !may(s, actor.id, "attendance"))
        requireValue(
          event!.session === d.session && event!.teams.flat().includes(player),
          "Organizer check-in is limited to this tournament and its participants.",
        );
      if (!manual) own(player);
      const hash = typeof d.challengeHash === "string" ? d.challengeHash : "";
      if (hash)
        requireValue(
          s.challenges.some(
            (c) =>
              c.hash === hash && c.session === d.session && c.expires > now,
          ),
          "Venue QR expired. Scan the current display.",
        );
      requireValue(
        d.present === true,
        "Confirm the player is physically present.",
      );
      checkIn(
        s,
        player,
        text(d, "session"),
        hash ? "venue_qr" : manual ? "manual" : "app",
        now,
        id,
      );
      break;
    }
    case "issue_qr": {
      permit("attendance");
      const session = s.sessions.find((x) => x.id === d.session);
      requireValue(
        session &&
          !session.cancelled &&
          now >= session.start &&
          now < session.end,
        "Choose a session currently in progress.",
      );
      const hash = nonempty(d, "challengeHash", 64);
      requireValue(/^[a-f0-9]{64}$/.test(hash), "Invalid challenge.");
      s.challenges = s.challenges.filter((c) => c.expires > now);
      s.challenges.push({
        hash,
        session: session.id,
        expires: Math.min(session.end, now + 90000),
      });
      break;
    }
    case "absence": {
      const player = text(d, "player");
      own(player);
      const session = s.sessions.find((x) => x.id === d.session);
      requireValue(
        session && !session.cancelled && now < session.end,
        "Session unavailable.",
      );
      requireValue(
        !s.attendance.some(
          (x) => x.player === player && x.session === d.session && !x.corrected,
        ),
        "Already checked in; ask staff to correct presence.",
      );
      if (
        !s.absences.some((x) => x.session === d.session && x.player === player)
      )
        s.absences.push({ session: session.id, player });
      break;
    }
    case "correct_attendance": {
      permit("attendance");
      const record = s.attendance.find((x) => x.id === d.attendance);
      requireValue(record, "Attendance not found.");
      record.reason = nonempty(d, "reason", 500);
      record.corrected = true;
      break;
    }
    case "event": {
      permit("events");
      const external = d.external === true;
      const teams = d.teams as string[][];
      requireValue(
        Array.isArray(teams) &&
          teams.length <= 128 &&
          teams.every(
            (t) =>
              Array.isArray(t) &&
              [1, 2].includes(t.length) &&
              t.every((x) => typeof x === "string"),
          ),
        "Use singles players or pairs.",
      );
      requireValue(
        external ||
          (teams.length >= 2 &&
            teams.every((t) => t.length === teams[0].length)),
        "Select at least two singles players or complete doubles teams.",
      );
      const ids = teams.flat();
      requireValue(
        new Set(ids).size === ids.length,
        "A player cannot appear twice.",
      );
      for (const p of ids) person(s, p);
      requireValue(
        ["round_robin", "single_elimination"].includes(String(d.format)),
        "Invalid tournament format.",
      );
      const bestOf = number(d, "bestOf", 1, 7);
      requireValue(bestOf % 2 === 1, "Best-of must be odd.");
      const source = text(d, "source", 500);
      requireValue(
        !source || /^https:\/\//.test(source),
        "Source must use HTTPS.",
      );
      const event: Competition = {
        id,
        name: nonempty(d, "name"),
        date: date(d, "date"),
        session: text(d, "session"),
        external,
        format: d.format as Competition["format"],
        teams,
        delegates: [],
        state: "draft",
        bestOf,
        winPoints: number(d, "winPoints", 0, 10),
        lossPoints: number(d, "lossPoints", 0, 10),
        source,
      };
      if (typeof d.tieBreaks === "string") {
        const rules = d.tieBreaks
          .split(",")
          .map((r) => r.trim())
          .filter(Boolean);
        requireValue(
          rules.every((r) =>
            ["game_difference", "point_difference", "head_to_head"].includes(r),
          ) && new Set(rules).size === rules.length,
          "Use distinct supported tie-break rules.",
        );
        event.tieBreaks = rules;
      }
      if (!external)
        requireValue(
          s.sessions.some((x) => x.id === event.session && !x.cancelled),
          "Select the internal tournament session.",
        );
      if (!external && d.present === true)
        for (const player of ids)
          checkIn(
            s,
            player,
            event.session,
            "manual",
            now,
            `${id}:presence:${player}`,
          );
      s.events.push(event);
      break;
    }
    case "propose_event": {
      const source = text(d, "source", 500);
      requireValue(
        !source || source.startsWith("https://"),
        "Source must use HTTPS.",
      );
      s.eventDrafts.push({
        id,
        author: actor.id,
        name: nonempty(d, "name"),
        date: date(d, "date"),
        source,
        linkedEvent: "",
      });
      break;
    }
    case "link_event": {
      permit("events");
      const draft = s.eventDrafts.find((e) => e.id === d.draft);
      requireValue(draft, "Proposed event not found.");
      const event = eventFor(s, text(d, "event"));
      requireValue(event.external, "Link to an external event.");
      draft.linkedEvent = event.id;
      for (const m of s.matches.filter((m) => m.draftEvent === draft.id)) {
        m.event = event.id;
        m.draftEvent = undefined;
      }
      break;
    }
    case "event_teams": {
      const event = eventFor(s, text(d, "event"));
      requireValue(
        organizer(s, actor.id, event) && event.state === "draft",
        "Edit teams before publication.",
      );
      const teams = d.teams as string[][];
      requireValue(
        Array.isArray(teams) &&
          teams.length >= 2 &&
          teams.length <= 128 &&
          teams.every(
            (t) =>
              Array.isArray(t) &&
              [1, 2].includes(t.length) &&
              t.length === teams[0].length,
          ) &&
          new Set(teams.flat()).size === teams.flat().length,
        "Use distinct singles players or complete doubles teams.",
      );
      teams.flat().forEach((id) => person(s, id));
      event.teams = teams;
      break;
    }
    case "delegate": {
      const event = eventFor(s, text(d, "event"));
      requireValue(
        may(s, actor.id, "coach") || may(s, actor.id, "events"),
        "Coach or event-manager access is required.",
      );
      const delegates = list(d, "players");
      delegates.forEach((p) =>
        requireValue(
          person(s, p).status === "player",
          "Delegate must be a club player.",
        ),
      );
      event.delegates = delegates;
      break;
    }
    case "event_state": {
      const event = eventFor(s, text(d, "event"));
      requireValue(
        organizer(s, actor.id, event),
        "Tournament organizer access required.",
      );
      const next = text(d, "state");
      if (next === "published") {
        requireValue(event.state === "draft", "Only drafts can be published.");
        if (!event.external) generateFixtures(s, event, actor.id, now);
      } else if (next === "in_progress") {
        requireValue(
          event.state === "published" && event.date === localDay(now),
          "Publish the tournament and start on its date.",
        );
        if (!event.external) {
          if (d.present === true)
            for (const player of event.teams.flat())
              checkIn(
                s,
                player,
                event.session,
                "manual",
                now,
                `${id}:presence:${player}`,
              );
          requireValue(
            event.teams
              .flat()
              .every((p) =>
                s.attendance.some(
                  (a) =>
                    a.player === p &&
                    a.session === event.session &&
                    !a.corrected,
                ),
              ),
            "Confirm/check in all physically present participants before starting.",
          );
        }
      } else if (next === "cancelled") nonempty(d, "reason", 500);
      else if (next === "completed") {
        requireValue(
          may(s, actor.id, "coach") || may(s, actor.id, "events"),
          "Staff must complete tournaments.",
        );
        requireValue(
          event.state === "in_progress",
          "Start the tournament first.",
        );
        const unfinished = s.matches.filter(
          (m) =>
            m.event === event.id &&
            !["confirmed", "auto_approved", "bye"].includes(m.status),
        );
        if (unfinished.length) {
          nonempty(d, "reason", 500);
          unfinished.forEach((m) => (m.status = "incomplete"));
        }
      } else throw new Error("Invalid tournament transition.");
      event.state = next;
      for (const player of event.teams.flat())
        notify(
          s,
          player,
          "event_update",
          event.id,
          now,
          `event-state:${id}:${player}`,
        );
      break;
    }
    case "match": {
      const sides = d.sides as string[][];
      requireValue(
        Array.isArray(sides) &&
          sides.length === 2 &&
          sides.every((t) => Array.isArray(t) && [1, 2].includes(t.length)) &&
          sides[0].length === sides[1].length &&
          new Set(sides.flat()).size === sides.flat().length,
        "Select two distinct singles players or doubles teams.",
      );
      sides.flat().forEach((p) => person(s, p));
      const event = d.event ? eventFor(s, text(d, "event")) : null;
      const staff =
        may(s, actor.id, "coach") || (event && organizer(s, actor.id, event));
      requireValue(
        staff || sides.flat().some((p) => represents(s, actor.id, p)),
        "Only a participant/guardian or organizer can create this match.",
      );
      if (
        event &&
        !event.external &&
        s.matches.some(
          (m) =>
            m.event === event.id &&
            m.sides
              .map((t) => [...t].sort().join())
              .sort()
              .join("|") ===
              sides
                .map((t) => [...t].sort().join())
                .sort()
                .join("|"),
        )
      )
        break; // Reuse the existing fixture; never double count.
      const draft =
        typeof d.draftEvent === "string" && d.draftEvent
          ? s.eventDrafts.find(
              (e) => e.id === d.draftEvent && e.author === actor.id,
            )
          : null;
      requireValue(
        !d.draftEvent || draft,
        "Choose your own private event proposal.",
      );
      requireValue(
        !(event && draft),
        "Choose a listed event or an unlisted proposal.",
      );
      const bestOf = number(d, "bestOf", 1, 7);
      requireValue(bestOf % 2 === 1, "Best-of must be odd.");
      const m = newMatch(
        id,
        actor.id,
        sides,
        bestOf,
        event?.id ?? "",
        text(d, "session"),
        now,
      );
      m.table = text(d, "table", 20);
      m.playedOn =
        typeof d.date === "string" && d.date
          ? date(d, "date")
          : (event?.date ?? draft?.date ?? localDay(now));
      m.draftEvent = draft?.id;
      const sameSides = (teams: string[][]) =>
        teams
          .map((t) => [...t].sort().join())
          .sort()
          .join("|");
      if (
        s.matches.some(
          (other) =>
            other.event === m.event &&
            other.draftEvent === m.draftEvent &&
            other.session === m.session &&
            other.playedOn === m.playedOn &&
            sameSides(other.sides) === sameSides(m.sides),
        )
      ) {
        requireValue(
          d.allowDuplicate === true,
          "A similar match already exists. Open it or confirm a separate repeat match.",
        );
        m.reason = nonempty(d, "duplicateReason", 500);
      }
      s.matches.push(m);
      break;
    }
    case "score": {
      const match = matchFor(s, text(d, "match"));
      const event = match.event ? eventFor(s, match.event) : null;
      const staff =
        may(s, actor.id, "coach") || (event && organizer(s, actor.id, event));
      requireValue(
        staff || match.sides.flat().some((p) => represents(s, actor.id, p)),
        "Participant or organizer access required.",
      );
      requireValue(
        !["confirmed", "auto_approved"].includes(match.status) ||
          may(s, actor.id, "coach"),
        "Only a coach can correct confirmed results.",
      );
      requireValue(
        bracketReady(s, match),
        "Previous bracket results are not confirmed.",
      );
      if (["confirmed", "auto_approved"].includes(match.status)) {
        match.reason = nonempty(d, "reason", 500);
        invalidateDependents(s, match);
      }
      requireValue(
        match.sides.every((t) => t.length > 0),
        "Wait for the previous bracket round.",
      );
      requireValue(
        !event || event.external || event.state === "in_progress",
        "Start the internal tournament before scoring.",
      );
      const games = d.games as number[][];
      requireValue(
        Array.isArray(games) &&
          games.length <= match.bestOf &&
          games.every(
            (g) =>
              Array.isArray(g) &&
              g.length === 2 &&
              g.every((n) => Number.isInteger(n) && n >= 0 && n <= 200),
          ),
        "Invalid game scores.",
      );
      match.games = games;
      match.aggregate = d.aggregate as number[] | null;
      if (d.incomplete === true) {
        match.status = "incomplete";
        break;
      }
      if (d.draft === true) {
        match.status = "draft";
        break;
      }
      scoreResult(match);
      requireValue(
        !match.aggregate || Boolean(event?.external || match.draftEvent),
        "Aggregate-only scores are for external event logs.",
      );
      const ownSide = match.sides.findIndex((t) =>
        t.some((p) => represents(s, actor.id, p)),
      );
      const opposing = ownSide >= 0 ? match.sides[1 - ownSide] : match.sides[1];
      match.reviewEligible = opposing.filter(
        (p) => person(s, p).status === "player",
      );
      match.submitted = now;
      match.deadline = now + 5 * 86400000;
      match.author = actor.id;
      match.status =
        (event?.external || match.draftEvent) &&
        match.reviewEligible.length === 0
          ? "reported"
          : "awaiting_review";
      for (const player of match.reviewEligible)
        notify(s, player, "match_review", match.id, now, `review:${id}`);
      if (
        match.reviewEligible.some(
          (p) => person(s, p).junior && !person(s, p).guardians.length,
        )
      )
        s.work.push({
          id,
          player: "",
          title: "Assisted match review required",
          permission: "coach",
          state: "open",
          assignee: "",
          comments: [],
        });
      break;
    }
    case "review": {
      const match = matchFor(s, text(d, "match"));
      const coach = may(s, actor.id, "coach");
      requireValue(
        coach ||
          (match.status === "awaiting_review" &&
            actor.id !== match.author &&
            match.reviewEligible.some((p) => represents(s, actor.id, p))),
        "Only the opposing side or an authorized coach can review.",
      );
      const approve = d.approve === true;
      if (approve)
        requireValue(
          bracketReady(s, match),
          "Previous bracket results are not confirmed.",
        );
      if (approve) scoreResult(match);
      if (!approve || coach) match.reason = nonempty(d, "reason", 500);
      match.status = approve ? "confirmed" : "changes_requested";
      if (approve) advanceBracket(s, match);
      else invalidateDependents(s, match);
      break;
    }
    case "reflection": {
      const player = text(d, "player");
      own(player);
      const match = matchFor(s, text(d, "match"));
      requireValue(
        match.sides.flat().includes(player),
        "Only participants can record personal reflections.",
      );
      const existing = s.reflections.find(
        (r) => r.match === match.id && r.player === player,
      );
      const good = list(d, "good"),
        improve = list(d, "improve");
      for (const tag of [...good, ...improve])
        requireValue(
          s.tags.some(
            (t) =>
              t.id === tag &&
              (t.active ||
                existing?.good.includes(tag) ||
                existing?.improve.includes(tag)),
          ),
          "Unknown or retired tag.",
        );
      const r: Reflection = {
        id: existing?.id ?? id,
        match: match.id,
        player,
        good,
        improve,
        note: text(d, "note"),
        updatedBy: actor.id,
      };
      if (d.remove === true)
        s.reflections = s.reflections.filter((x) => x.id !== existing?.id);
      else if (existing) Object.assign(existing, r);
      else s.reflections.push(r);
      break;
    }
    case "tag": {
      permit("coach");
      const existing = s.tags.find((t) => t.id === d.tag);
      if (existing) existing.active = d.active === true;
      else s.tags.push({ id, label: nonempty(d, "name", 60), active: true });
      break;
    }
    case "note": {
      permit("coach");
      const player = text(d, "player");
      person(s, player);
      s.notes.push({ id, player, body: nonempty(d, "body"), author: actor.id });
      break;
    }
    case "assessment": {
      permit("coach");
      const player = text(d, "player");
      person(s, player);
      s.assessments.push({
        id,
        player,
        strengths: nonempty(d, "strengths"),
        improvements: nonempty(d, "improvements"),
        goals: nonempty(d, "goals"),
        family: "",
        coach: "",
        published: false,
      });
      break;
    }
    case "signoff": {
      const a = s.assessments.find((a) => a.id === d.assessment);
      requireValue(a, "Summary not found.");
      if (d.side === "family") {
        own(a.player);
        requireValue(actor.id !== a.coach, "Two distinct people must sign.");
        a.family = actor.id;
      } else {
        permit("coach");
        requireValue(actor.id !== a.family, "Two distinct people must sign.");
        a.coach = actor.id;
      }
      a.published = Boolean(a.family && a.coach);
      break;
    }
    case "page": {
      permit("content");
      const event = text(d, "event");
      if (event) eventFor(s, event);
      const title = nonempty(d, "title", 120);
      const body = nonempty(d, "body", 10000);
      // Posts are shown as plain text; refuse markup, script tags and javascript: links outright.
      requireValue(
        !/[<>]|javascript:/i.test(title) && !/[<>]|javascript:/i.test(body),
        "Posts are plain text. Remove angle brackets, script tags and javascript: links.",
      );
      const page = {
        id: typeof d.page === "string" && d.page ? d.page : id,
        title,
        body,
        kind: nonempty(d, "kind", 30),
        published: d.published === true,
        event,
      };
      const old = s.pages.find((p) => p.id === page.id);
      if (old) Object.assign(old, page);
      else s.pages.push(page);
      break;
    }
    case "website": {
      permit("access");
      const website = new URL(nonempty(d, "url", 500));
      requireValue(
        website.protocol === "https:" &&
          !website.username &&
          !website.password &&
          d.verified === true,
        "Confirm an approved HTTPS website without embedded credentials.",
      );
      nonempty(d, "reason", 500);
      s.website = website.href;
      break;
    }
    case "invite": {
      permit("communications");
      const event = eventFor(s, text(d, "event"));
      requireValue(
        event.state !== "draft" && event.state !== "cancelled",
        "Publish the event first.",
      );
      for (const p of s.people.filter((p) => !p.junior && p.marketing))
        notice(
          s,
          p.id,
          "event_invitation",
          `Club event: ${event.name}`,
          event.id,
          now,
          `event:${event.id}:${p.id}`,
        );
      break;
    }
    case "booking_settings": {
      permit("access");
      requireValue(typeof d.enabled === "boolean", "Choose whether table bookings are enabled.");
      s.settings.tableBookingsEnabled = d.enabled;
      if (d.enabled) reconcileTimetable(s, now, actor.id);
      break;
    }
    case "settings": {
      permit("privacy");
      s.settings.privacy = text(d, "privacy");
      s.settings.safeguarding = text(d, "safeguarding");
      s.settings.policy = text(d, "policy", 10000);
      if (d.retentionApproved === true) {
        requireValue(
          s.settings.privacy && s.settings.policy,
          "Publish privacy contact and approved policy before enabling retention.",
        );
        nonempty(d, "reason", 500);
      }
      s.settings.retentionApproved = d.retentionApproved === true;
      break;
    }
    case "operations_settings": {
      permit("membership");
      s.settings.trialMonths = number(d, "trialMonths", 1, 24);
      requireValue(
        Array.isArray(d.reminders) &&
          (d.reminders as unknown[]).every((n) => n === 3 || n === 10),
        "Reminders must be 3 or 10 days.",
      );
      s.settings.reminders = [...new Set(d.reminders as number[])];
      if (may(s, actor.id, "booking")) {
        s.settings.cancelHours = number(d, "cancelHours", 0, 168);
      }
      if (may(s, actor.id, "attendance"))
        s.settings.dailyDigest = d.dailyDigest === true;
      break;
    }
    case "digest_settings": {
      permit("attendance");
      const time = text(d, "time", 5);
      requireValue(
        /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time),
        "Use a valid Ireland local digest time.",
      );
      s.settings.dailyDigest = d.enabled === true;
      s.settings.digestTime = time;
      break;
    }
    case "data_export": {
      const subject = text(d, "player");
      requireValue(
        represents(s, actor.id, subject) || may(s, actor.id, "privacy"),
        "Own/guardian or privacy permission required.",
      );
      person(s, subject);
      d.reason = `Permitted personal-data export for ${subject}`;
      break;
    }
    case "data_request": {
      const subject = text(d, "player");
      requireValue(
        represents(s, actor.id, subject) || may(s, actor.id, "privacy"),
        "Own/guardian or privacy permission required.",
      );
      person(s, subject);
      const reason = nonempty(d, "reason", 500);
      s.work.push({
        id,
        player: subject,
        title:
          "Personal-data request: human verification and retention review required",
        state: "open",
        assignee: "",
        comments: [reason],
        permission: "privacy",
      });
      break;
    }
    case "work": {
      const w = s.work.find((w) => w.id === d.work);
      requireValue(w, "Work item not found.");
      const permission = w.permission ?? "membership";
      permit(permission);
      const target = text(d, "assignee");
      requireValue(
        !target || may(s, target, permission),
        "Assignee must retain the required management permission.",
      );
      const state = text(d, "state");
      requireValue(
        ["open", "claimed", "resolved"].includes(state),
        "Invalid work state.",
      );
      w.assignee = target;
      w.state = state as Work["state"];
      const comment = text(d, "comment", 500);
      if (comment)
        w.comments.push(
          `${new Date(now).toISOString()} · ${person(s, actor.id).name}: ${comment}`,
        );
      break;
    }
    case "jobs": {
      requireValue(
        actor.system || may(s, actor.id, "communications"),
        "Scheduler access required.",
      );
      runJobs(s, now);
      break;
    }
    default:
      if (!command.type.startsWith("shop_")) throw new Error("Unknown club operation.");
      { const result = shopTransition(s.shop, actor, command, now, { club: s.club, enabled: featureEnabled(s, "shop"), seller: may(s, actor.id, "shop"), junior: s.people.some(p => p.id === actor.id && p.junior), upload: actor.shopUpload }); s.shop = result.shop; shopEffects(s, result.events, now, id); }

  }
  const changes: Record<string, unknown> = {};
  for (const key of Object.keys(s) as (keyof ClubState)[])
    if (
      !["audit", "processed", "version"].includes(key) &&
      JSON.stringify(s[key]) !== JSON.stringify(auditBefore[key])
    ) {
      const before = auditBefore[key],
        after = s[key];
      if (key === "shop" && s.shop) { changes.shop = shopAudit(auditBefore.shop, s.shop); continue; }
      if (key === "board") {
        const changed = [
          ...new Set(
            [...auditBefore.board.requests, ...s.board.requests].map(
              (r) => r.id,
            ),
          ),
        ].filter(
          (id) =>
            JSON.stringify(
              auditBefore.board.requests.find((r) => r.id === id),
            ) !== JSON.stringify(s.board.requests.find((r) => r.id === id)),
        );
        const tables = [
          ...new Set([
            ...Object.keys(auditBefore.board.tables),
            ...Object.keys(s.board.tables),
          ]),
        ].filter(
          (id) =>
            JSON.stringify(auditBefore.board.tables[id]) !==
            JSON.stringify(s.board.tables[id]),
        );
        changes.board = {
          requests: {
            before: auditBefore.board.requests.filter((r) =>
              changed.includes(r.id),
            ),
            after: s.board.requests.filter((r) => changed.includes(r.id)),
          },
          tables: {
            before: Object.fromEntries(
              tables.map((id) => [id, auditBefore.board.tables[id]]),
            ),
            after: Object.fromEntries(
              tables.map((id) => [id, s.board.tables[id]]),
            ),
          },
        };
        continue;
      }
      if (
        Array.isArray(before) &&
        Array.isArray(after) &&
        after.every((x) => x && typeof x === "object" && "id" in x) &&
        before.every((x) => x && typeof x === "object" && "id" in x)
      ) {
        const oldRows = before as { id: string }[],
          newRows = after as { id: string }[];
        const changed = [
          ...new Set([...oldRows, ...newRows].map((x) => x.id)),
        ].filter(
          (id) =>
            JSON.stringify(oldRows.find((x) => x.id === id)) !==
            JSON.stringify(newRows.find((x) => x.id === id)),
        );
        changes[key] = {
          before: oldRows.filter((x) => changed.includes(x.id)),
          after: newRows.filter((x) => changed.includes(x.id)),
        };
      } else changes[key] = { before, after };
    }
  if (command.type === "jobs" && Object.keys(changes).length === 0)
    return original;
  s.audit.push({
    id,
    actor: actor.id,
    action: command.type,
    at: new Date(now).toISOString(),
    reason:
      [
        "membership",
        "leave",
        "claim_profile",
        "extend_trial",
        "cancel_session",
        "close_hall",
        "reopen_hall",
        "reschedule_booking",
        "review",
        "score",
        "website",
        "event_state",
        "settings",
        "data_request",
        "data_export",
      ].includes(command.type) && typeof d.reason === "string"
        ? d.reason.trim().slice(0, 500)
        : undefined,
    acknowledgementSelected: ["membership", "payment"].includes(command.type)
      ? d.acknowledge === true
      : undefined,
    changes:
      command.type === "jobs" && s.settings.retentionApproved
        ? Object.fromEntries(
            Object.keys(changes).map((key) => [
              key,
              [
                "attendance",
                "board",
                "notices",
                "memberships",
                "payments",
                "notes",
              ].includes(key)
                ? { changed: true }
                : changes[key],
            ]),
          )
        : changes,
  });
  s.processed.push(`${actor.id}:${id}`);
  s.version++;
  return s;
}

function generateFixtures(
  s: ClubState,
  event: Competition,
  actor: string,
  now: number,
) {
  requireValue(
    !s.matches.some((m) => m.event === event.id),
    "Fixtures already generated.",
  );
  if (event.format === "round_robin") {
    event.teams.forEach((a, i) =>
      event.teams.slice(i + 1).forEach((b, j) => {
        const m = newMatch(
          `${event.id}:${i}:${i + j + 1}`,
          actor,
          [a, b],
          event.bestOf,
          event.id,
          event.session,
          now,
        );
        m.playedOn = event.date;
        s.matches.push(m);
      }),
    );
    return;
  }
  const size = 2 ** Math.ceil(Math.log2(event.teams.length));
  const rounds = Math.log2(size);
  // Spread byes across first-round pairs rather than producing empty-v-empty matches.
  const missing = size - event.teams.length;
  const ordered: string[][] = [];
  const teams = [...event.teams];
  for (let i = 0; i < size / 2; i++) {
    ordered.push(teams.shift() ?? []);
    ordered.push(i < missing ? [] : (teams.shift() ?? []));
  }
  for (let round = 1; round <= rounds; round++)
    for (let i = 0; i < size / 2 ** round; i++) {
      const m = newMatch(
        `${event.id}:r${round}:${i}`,
        actor,
        round === 1 ? [ordered[i * 2], ordered[i * 2 + 1]] : [[], []],
        event.bestOf,
        event.id,
        event.session,
      );
      m.round = round;
      m.playedOn = event.date;
      m.next =
        round < rounds ? `${event.id}:r${round + 1}:${Math.floor(i / 2)}` : "";
      m.nextSlot = i % 2;
      s.matches.push(m);
    }
  for (const m of s.matches.filter(
    (m) => m.event === event.id && m.round === 1,
  ))
    if (m.sides.some((t) => !t.length)) {
      m.status = "bye";
      m.reason = "Bye: no match result or statistics created";
      const team = m.sides.find((t) => t.length)!;
      if (m.next) matchFor(s, m.next).sides[m.nextSlot] = team;
    }
}

/** The club state with its dated timetable sessions brought up to date. Used for every read, so a new club is bookable at once. */
export function withTimetableSessions(state: ClubState, now = Date.now()): ClubState {
  const s = structuredClone(upgradeClubState(state));
  reconcileTimetable(s, now, "view");
  return s;
}

export function clubView(state: ClubState, actor: string, actorEmail = ""): ClubState {
  const s = withTimetableSessions(state);
  const roster =
    actor === s.owner ||
    s.people.some(
      (p) => p.id === actor && ["player", "guest"].includes(p.status),
    ) ||
    Boolean(s.grants[actor]?.length);
  const family = (id: string) => represents(state, actor, id);
  const membership = may(s, actor, "membership"),
    coach = may(s, actor, "coach"),
    booking = may(s, actor, "booking");
  s.people = s.people
    .filter((p) => roster || family(p.id))
    .map((p) =>
      membership || family(p.id)
        ? p
        : {
            ...p,
            dateOfBirth: undefined,
            ageGroup: p.dateOfBirth
              ? ageGroup(p.dateOfBirth, localDay(Date.now()))
              : p.junior
                ? "Junior"
                : "Adult",
            email: "",
            emailVerified: false,
            recordEmail: undefined,
            mobile: "",
            alternateContacts: undefined,
            primaryContact: undefined,
            guardians: [],
            marketing: false,
            accountLinked: undefined,
            trialStartedAt: undefined,
            consentAt: undefined,
            consentBy: undefined,
          },
    );
  s.grants = may(s, actor, "access")
    ? s.grants
    : { [actor]: s.grants[actor] ?? [] };
  s.invitations = may(s, actor, "access") ? s.invitations : [];
  s.claims = may(s, actor, "membership")
    ? (s.claims ?? [])
    : (s.claims ?? []).filter((c) => c.status === "pending" && Boolean(actorEmail) && c.email === actorEmail.toLowerCase());
  s.memberships = s.memberships.filter((m) => membership || family(m.player));
  s.payments = s.payments.filter((p) =>
    s.memberships.some((m) => m.id === p.membership),
  );
  s.board.requests = s.board.requests.map((r) =>
    booking || family(r.playerId) || family(r.requesterId)
      ? r
      : { ...r, playerId: "", requesterId: "", partnerName: null },
  );
  s.attendance = s.attendance.filter(
    (a) =>
      may(s, actor, "attendance") ||
      may(s, actor, "events") ||
      coach ||
      family(a.player),
  );
  s.absences = s.absences.filter(
    (a) => may(s, actor, "attendance") || family(a.player),
  );
  s.reflections = s.reflections.filter((r) => coach || family(r.player));
  s.notes = coach ? s.notes : [];
  s.assessments = s.assessments.filter((a) => coach || family(a.player));
  s.notices = s.notices.filter(n => n.to === actor || (n.kind.startsWith("shop_") ? may(s, actor, "shop") && n.category === "shop" : may(s, actor, "communications")));
  s.work = s.work.filter((w) => may(s, actor, w.permission ?? "membership"));
  s.audit = s.audit
    .filter(
      (a) =>
        !(
          ["data_request", "data_export"].includes(a.action) &&
          !may(s, actor, "privacy")
        ),
    )
    .filter(
      (a) =>
        may(s, actor, "access") ||
        (membership &&
          [
            "membership",
            "payment",
            "plan",
            "trial",
            "extend_trial",
            "person",
            "claim_profile",
            "leave",
          ].includes(a.action)) ||
        (coach &&
          [
            "match",
            "score",
            "review",
            "note",
            "assessment",
            "signoff",
            "reflection",
            "event",
            "event_state",
            "event_teams",
          ].includes(a.action)) ||
        (may(s, actor, "privacy") &&
          ["settings", "data_request", "data_export"].includes(a.action)),
    )
    .map((a) => ({
      ...a,
      changes: Object.fromEntries(
        Object.entries(a.changes).filter(
          ([key]) =>
            ![
              "challenges",
              ...(!may(s, actor, "shop") ? ["shop"] : []),
              ...(!may(s, actor, "access") ? ["invitations"] : []),
              ...(!coach ? ["notes", "reflections", "assessments"] : []),
              ...(!membership ? ["people", "memberships", "payments"] : []),
              ...(!may(s, actor, "booking") ? ["board"] : []),
              ...(!(
                may(s, actor, "attendance") ||
                may(s, actor, "events") ||
                coach
              )
                ? ["attendance", "absences"]
                : []),
              ...(!may(s, actor, "events") ? ["eventDrafts"] : []),
              ...(!may(s, actor, "content") ? ["pages"] : []),
              ...(!may(s, actor, "communications") ? ["notices"] : []),
            ].includes(key),
        ),
      ),
    }));
  s.audit = s.audit.filter(a => !a.action.startsWith("shop_") || a.actor === actor || may(s, actor, "shop"));
  s.audit = s.audit.map((a) => {
    const delta = a.changes.work as
      | { before?: Work[]; after?: Work[] }
      | undefined;
    if (!delta) return a;
    return {
      ...a,
      changes: {
        ...a.changes,
        work: {
          before: (delta.before ?? []).filter((w) =>
            may(s, actor, w.permission ?? "membership"),
          ),
          after: (delta.after ?? []).filter((w) =>
            may(s, actor, w.permission ?? "membership"),
          ),
        },
      },
    };
  });
  s.pages = s.pages.filter((p) => p.published || may(s, actor, "content"));
  s.processed = [];
  s.challenges = [];
  s.eventDrafts = s.eventDrafts.filter(
    (e) => e.author === actor || may(s, actor, "events"),
  );
  s.matches = s.matches.filter(
    (m) =>
      !m.draftEvent ||
      may(s, actor, "coach") ||
      may(s, actor, "events") ||
      m.sides.flat().some(family),
  );
  if (!roster && actor !== s.owner) {
    s.people = s.people.filter((p) => family(p.id));
    s.matches = s.matches.filter((m) => m.sides.flat().some(family));
    s.events = s.events
      .filter((e) => e.state === "published")
      .map((e) => ({ ...e, teams: [], delegates: [] }));
    s.assessments = s.assessments.filter((a) => family(a.player));
  }
  s.shop = privateShop(s.shop, actor, may(s, actor, "shop"), featureEnabled(s, "shop"), Date.now());
  return s;
}

export function attendanceReport(s: ClubState, from: string, to: string) {
  const visits = s.attendance.filter(
    (a) =>
      !a.corrected &&
      localDay(Date.parse(a.at)) >= from &&
      localDay(Date.parse(a.at)) <= to,
  );
  const daily = new Map<string, number>(),
    weekly = new Map<string, number>(),
    monthly = new Map<string, number>(),
    players = new Map<string, number>(),
    segments = new Map<string, number>();
  for (const a of visits) {
    const day = localDay(Date.parse(a.at));
    daily.set(day, (daily.get(day) ?? 0) + 1);
    const date = new Date(day + "T12:00:00Z");
    const week = new Date(
      date.getTime() - ((date.getUTCDay() + 6) % 7) * 86400000,
    )
      .toISOString()
      .slice(0, 10);
    weekly.set(week, (weekly.get(week) ?? 0) + 1);
    monthly.set(day.slice(0, 7), (monthly.get(day.slice(0, 7)) ?? 0) + 1);
    players.set(a.player, (players.get(a.player) ?? 0) + 1);
    segments.set(a.membership, (segments.get(a.membership) ?? 0) + 1);
  }
  return {
    total: visits.length,
    unique: players.size,
    daily: [...daily].sort(),
    weekly: [...weekly].sort(),
    monthly: [...monthly].sort(),
    utilization: s.sessions
      .filter((x) => x.date >= from && x.date <= to)
      .map((session) => ({
        id: session.id,
        title: session.label,
        capacity: session.capacity,
        visits: visits.filter((a) => a.session === session.id).length,
      })),
    top: [...players].sort((a, b) => b[1] - a[1]),
    segments: [...segments],
  };
}

export function personalExport(s: ClubState, actor: string, player: string) {
  requireValue(
    represents(s, actor, player) || may(s, actor, "privacy"),
    "Own/guardian or privacy permission required.",
  );
  const profile = person(s, player),
    memberships = s.memberships.filter((m) => m.player === player);
  const matchIds = s.matches
    .filter((m) => m.sides.flat().includes(player))
    .map((m) => m.id);
  return {
    club: s.name,
    profile,
    memberships,
    payments: s.payments.filter((p) =>
      memberships.some((m) => m.id === p.membership),
    ),
    bookings: s.board.requests.filter((r) => r.playerId === player),
    attendance: s.attendance.filter((a) => a.player === player),
    availability: s.absences.filter((a) => a.player === player),
    matches: s.matches.filter((m) => matchIds.includes(m.id)),
    reflections: s.reflections.filter((r) => r.player === player),
    development: s.assessments.filter(
      (a) => a.player === player && a.published,
    ),
    restrictedRecordsRequireHumanReview: true,
  };
}

export function matchStatistics(
  s: ClubState,
  player: string,
  event = "",
  from = "",
  to = "",
) {
  const result = {
    reviewed: { played: 0, won: 0, lost: 0 },
    reported: { played: 0, won: 0, lost: 0 },
    pending: 0,
    incomplete: 0,
  };
  for (const m of s.matches.filter(
    (m) =>
      m.sides.flat().includes(player) &&
      (!event || m.event === event) &&
      (!from || m.playedOn >= from) &&
      (!to || m.playedOn <= to),
  )) {
    if (m.status === "bye") continue;
    if (m.status === "incomplete") {
      result.incomplete++;
      continue;
    }
    if (!["confirmed", "auto_approved", "reported"].includes(m.status)) {
      result.pending++;
      continue;
    }
    const scores = scoreResult(m),
      side = m.sides.findIndex((t) => t.includes(player));
    const group = m.status === "reported" ? result.reported : result.reviewed;
    group.played++;
    if (side === scores.winner) group.won++;
    else group.lost++;
  }
  return result;
}

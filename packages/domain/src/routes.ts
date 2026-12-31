export const clubViews = [
  "overview",
  "shop",
  "timetable",
  "booking",
  "people",
  "attendance",
  "sessions",
  "matches",
  "tournaments",
  "coaching",
  "communications",
  "management",
];
/** An explicit ready address opts into app navigation; otherwise keep the local workspace. */
export function memberWorkspaceLink(address: string | null | undefined, club: string, view = "overview") {
  const hash = `#${new URLSearchParams({ club, view: clubViews.includes(view) ? view : "overview" })}`;
  if (!address) return hash;
  try {
    const url = new URL(address);
    if (url.protocol === "https:" && !url.username && !url.password && url.pathname === "/" && !url.search && !url.hash) return `${url.origin}/${hash}`;
  } catch { /* Fail closed to the embedded workspace. */ }
  return hash;
}
export function safeClubReturn(value: string) {
  if (!value.startsWith("#")) return "#club-portal";
  const input = new URLSearchParams(value.slice(1)),
    output = new URLSearchParams();
  const club = input.get("club"),
    view = input.get("view"),
    event = input.get("event");
  if (
    club &&
    /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(club)
  )
    output.set("club", club);
  if (view && clubViews.includes(view)) output.set("view", view);
  if (event && /^[a-zA-Z0-9:_-]{1,128}$/.test(event))
    output.set("event", event);
  const invite = input.get("invite");
  if (invite && /^[a-zA-Z0-9:_-]{1,128}$/.test(invite)) output.set("invite", invite);
  return output.size ? `#${output}` : "#club-portal";
}

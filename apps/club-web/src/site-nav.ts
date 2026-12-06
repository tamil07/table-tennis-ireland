// Site menu: five top-level groups. Each item has the address used on the home page (a section, for example #sessions)
// and the address used on the other pages (for example /#sessions). Items can depend on a club feature being on.

export type NavItem = {
  label: string;
  home: string;
  page: string;
  feature?: "news" | "calendar" | "eventArchive";
};
export type NavGroup = { label: string; items: NavItem[] };

export const SITE_NAV: NavGroup[] = [
  {
    label: "Play",
    items: [
      { label: "Table bookings", home: "#club-portal", page: "/#club-portal" },
      { label: "Sessions", home: "#sessions", page: "/#sessions" },
      { label: "Calendar", home: "/calendar", page: "/calendar", feature: "calendar" },
    ],
  },
  {
    label: "News",
    items: [
      { label: "News", home: "/news", page: "/news", feature: "news" },
      { label: "Event archive", home: "/events", page: "/events", feature: "eventArchive" },
    ],
  },
  {
    label: "About",
    items: [
      { label: "About the club", home: "#about", page: "/about" },
      { label: "Policies", home: "/policies", page: "/policies" },
    ],
  },
  {
    label: "Membership",
    items: [
      { label: "Membership", home: "#membership", page: "/#membership" },
      { label: "FAQ", home: "#faq", page: "/#faq" },
    ],
  },
  {
    label: "Contact",
    items: [{ label: "Contact", home: "#contact", page: "/#contact" }],
  },
];

/** Groups with their items, leaving out items whose feature is switched off. Empty groups are removed. */
export function visibleGroups(features: Partial<Record<"news" | "calendar" | "eventArchive", boolean>>): NavGroup[] {
  return SITE_NAV.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.feature || features[item.feature] !== false),
  })).filter((group) => group.items.length > 0);
}

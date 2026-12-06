import { useEffect, useRef, useState } from "react";
import { visibleGroups, type NavItem } from "./site-nav";

/**
 * Site menu using the WAI-ARIA disclosure pattern: each group is a real button with aria-expanded and aria-controls,
 * and its panel is shown or hidden with the `hidden` attribute. One group is open at a time. The open group closes on
 * Escape, on a tap or click outside the menu, and after a link is chosen. Works the same on phones and keyboards.
 */
export function SiteMenu({
  features,
  hrefOf,
  markCurrent = false,
  onNavigate,
}: {
  features: Partial<Record<"news" | "calendar" | "eventArchive", boolean>>;
  hrefOf: (item: NavItem) => string;
  markCurrent?: boolean;
  onNavigate?: () => void;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const here = typeof window !== "undefined" ? window.location.pathname.replace(/\/+$/, "") || "/" : "/";

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(null);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="site-menu" ref={root}>
      {visibleGroups(features).map((group) => {
        if (group.items.length === 1) {
          const [item] = group.items;
          return (
            <a key={group.label} href={hrefOf(item)} onClick={() => onNavigate?.()}>
              {group.label}
            </a>
          );
        }
        const id = `menu-${group.label.toLowerCase().replace(/[^a-z]+/g, "-")}`;
        const isOpen = open === group.label;
        return (
          <div key={group.label} className="menu-group">
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={id}
              onClick={() => setOpen(isOpen ? null : group.label)}
            >
              {group.label}
              <span aria-hidden="true" className="menu-caret">
                {isOpen ? "▴" : "▾"}
              </span>
            </button>
            <div id={id} className="menu-panel" hidden={!isOpen}>
              {group.items.map((item) => {
                const current = markCurrent && (item.page.split("#")[0] || "/") === here;
                return (
                  <a
                    key={item.label}
                    href={hrefOf(item)}
                    aria-current={current ? "page" : undefined}
                    onClick={() => {
                      setOpen(null);
                      onNavigate?.();
                    }}
                  >
                    {item.label}
                  </a>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

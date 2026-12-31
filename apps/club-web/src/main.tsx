import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { AboutPage, NewsPostPage, PoliciesPage, PageShell } from "./Pages";
import { usePublishedClubStatus } from "@tti/ui";
import { EventArchivePage, NewsArchivePage, NewsPage } from "./Newsroom";
import { CalendarPage } from "./CalendarPage";
import { EventPage } from "./EventPage";
import { ShopPage } from "./ShopPage";
import "@tti/ui/tailwind.css";
import "./styles.css";

/** Address-based pages for the club's news and events; everything else is the home page. */
function Route() {
  const path = window.location.pathname.replace(/\/+$/, "");
  const { features } = usePublishedClubStatus();
  const disabled = (path.startsWith("/news") && features.news === false) || (path === "/calendar" && features.calendar === false) || (path.startsWith("/events") && features.eventArchive === false);
  if (disabled) return <PageShell title="Temporarily unavailable"><p>The club has paused this section. Existing records are retained. Please contact Leeside for information.</p></PageShell>;
  if (path === "/news") return <NewsPage />;
  if (path === "/news/archive") return <NewsArchivePage />;
  if (path.startsWith("/news/")) return <NewsPostPage slug={decodeURIComponent(path.slice(6))} />;
  if (path === "/events") return <EventArchivePage />;
  if (path.startsWith("/events/"))
    return <EventPage slug={decodeURIComponent(path.slice(8))} />;
  if (path === "/calendar") return <CalendarPage />;
  if (path === "/about") return <AboutPage />;
  if (path === "/policies") return <PoliciesPage />;
  if (path === "/shop") return <ShopPage />;
  return <App />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Route />
  </StrictMode>,
);

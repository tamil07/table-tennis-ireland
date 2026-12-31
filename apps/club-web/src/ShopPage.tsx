import { memberWorkspaceLink, pilotClubId } from "@tti/domain";
import { ShopCatalogueView, usePublishedClubStatus } from "@tti/ui";
import { PageShell } from "./Pages";

export function ShopPage() {
  const { status, data, features, memberAppUrl } = usePublishedClubStatus();
  if (status !== "ready" || features.shop !== true || !data?.shop)
    return (
      <PageShell title="Page unavailable">
        <p>Please contact the club for information.</p>
      </PageShell>
    );
  return (
    <PageShell title="Club shop">
      <p>
        Members and visitors can request club products using a verified adult
        account. Membership is not required.
      </p>
      <ShopCatalogueView
        club={pilotClubId}
        catalogue={data.shop}
        signin={
          memberAppUrl
            ? memberWorkspaceLink(memberAppUrl, pilotClubId, "shop")
            : `/${memberWorkspaceLink(null, pilotClubId, "shop")}`
        }
      />
    </PageShell>
  );
}

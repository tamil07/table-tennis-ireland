import { mkdirSync, copyFileSync } from "node:fs";
const target = "supabase/functions/_shared/domain";
mkdirSync(target, { recursive: true });
for (const file of [
  "operations.ts",
  "club-shop.ts",
  "shop-media.ts",
  "session-booking.ts",
  "holidays.ts",
  "timetable.ts",
  "atom-feed.ts",
  "club-defaults.ts",
])
  copyFileSync(`packages/domain/src/${file}`, `${target}/${file}`);
console.log(
  "Prepared function-local copies of the canonical shared rules. Never edit generated copies.",
);

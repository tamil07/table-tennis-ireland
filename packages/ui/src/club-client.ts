/// <reference types="vite/client" />
import { createClient } from "@supabase/supabase-js";
import {
  applyClubCommand,
  clubView,
  demoClub,
  personalExport,
  upgradeClubState,
} from "@tti/domain";
import type { ClubState, ClubCommand } from "@tti/domain";
const env = import.meta.env;
export const liveMode = env.VITE_ENABLE_LIVE === "true";
export const phoneEnabled = env.VITE_ENABLE_PHONE_LOGIN === "true";
export const authClient =
  liveMode && env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY
    ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_ANON_KEY)
    : null;
const key = "tti-operations-synthetic-v1";
function localState() {
  let saved: string | null;
  try {
    saved = localStorage.getItem(key);
  } catch {
    /* Blocked storage falls back to memory. */
    return memory;
  }
  if (saved === null) return memory;
  let parsed: unknown;
  try { parsed = JSON.parse(saved); }
  catch { throw new Error("Saved synthetic club data is invalid JSON. It has not been reset."); }
  return upgradeClubState(parsed);
}
let memory = demoClub();
const snapshots = new Map<string, ClubState>();
export const hashCode = async (value: string) =>
  [
    ...new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
  ]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
export async function readClub(
  club: string,
  actor: string,
): Promise<ClubState> {
  if (!liveMode) return clubView(localState(), actor);
  if (!authClient) throw new Error("Live environment variables are missing.");
  const cached = snapshots.get(`${club}:${actor}`);
  const { data, error } = await authClient.functions.invoke("club-api", {
    body: { club, version: cached?.version },
  });
  if (error)
    throw new Error(
      "Cannot load club data. Check sign-in, function deployment and APP_ORIGINS.",
    );
  if (data?.error) throw new Error(data.error);
  if (data?.unchanged && cached) return cached;
  const state = upgradeClubState(data?.state);
  snapshots.set(`${club}:${actor}`, state);
  return state;
}
export async function readClubs(): Promise<
  { id: string; name: string; status?: string }[]
> {
  if (!authClient) return [];
  const { data, error } = await authClient.functions.invoke("club-api", {
    body: { list: true },
  });
  if (error || data?.error) throw new Error("Cannot load your club list.");
  return data.clubs;
}
export async function resolveClubCode(
  code: string,
): Promise<{ id: string; name: string }> {
  const response = await fetch(
    `${env.VITE_SUPABASE_URL}/functions/v1/club-public?join=${encodeURIComponent(code.trim())}`,
  );
  if (!response.ok) throw new Error("Club code not found.");
  return response.json();
}
export async function sendClub(
  club: string,
  actor: string,
  command: ClubCommand,
): Promise<{ state: ClubState; qr?: string }> {
  if (liveMode) {
    if (!authClient) throw new Error("Live environment variables are missing.");
    const { data, error } = await authClient.functions.invoke("club-api", {
      body: { club, command },
    });
    if (error) {
      let message =
        "Request outcome is unknown. Refresh before retrying with the same request identifier.";
      try {
        const body = await error.context?.json();
        message = body?.error ?? message;
      } catch {
        /* Preserve safe fallback. */
      }
      throw new Error(message);
    }
    if (data?.error) throw new Error(data.error);
    const state = upgradeClubState(data?.state);
    snapshots.set(`${club}:${actor}`, state);
    return { ...data, state };
  }
  const before = localState();
  let qr: string | undefined;
  if (command.type === "issue_qr") {
    qr = crypto.randomUUID() + crypto.randomUUID();
    command.data.challengeHash = await hashCode(qr);
  }
  if (
    command.type === "checkin" &&
    typeof command.data.code === "string" &&
    command.data.code
  ) {
    command.data.challengeHash = await hashCode(command.data.code);
    delete command.data.code;
  }
  const after = applyClubCommand(
    before,
    { id: actor, email: `${actor}@example.invalid`, verified: true },
    command,
  );
  memory = after;
  try {
    localStorage.setItem(key, JSON.stringify(after));
  } catch {
    /* Memory-only mode. */
  }
  window.dispatchEvent(new Event("tti-local-change"));
  return { state: clubView(after, actor), qr };
}
export function resetClub() {
  memory = demoClub();
  try {
    localStorage.removeItem(key);
  } catch {
    /* Memory-only. */
  }
}
export async function exportPerson(
  club: string,
  actor: string,
  player: string,
) {
  if (!liveMode) {
    const before = localState();
    const result = personalExport(before, actor, player);
    await sendClub(club, actor, {
      id: crypto.randomUUID(),
      type: "data_export",
      expectedVersion: before.version,
      data: { player },
    });
    return result;
  }
  if (!authClient) throw new Error("Live environment is not configured.");
  const { data, error } = await authClient.functions.invoke("club-api", {
    body: { club, exportSubject: player },
  });
  if (error || data?.error)
    throw new Error(
      "Export failed. Check current permissions and refresh before retrying.",
    );
  return data.export;
}

const previewShopPhotos = new Map<string, string>();
export async function uploadShopPhoto(club: string, actor: string, file: File, version: number, request: string): Promise<{ state: ClubState; media: string }> {
  const { prepareShopPhoto } = await import("./shop-photo-client");
  const photo = await prepareShopPhoto(file);
  if (liveMode) {
    if (!authClient) throw new Error("Sign in first.");
    const form = new FormData(); form.set("club", club); form.set("request", request); form.set("version", String(version)); form.set("photo", photo.blob, "product.jpg");
    const { data, error } = await authClient.functions.invoke("club-api", { body: form });
    if (error || data?.error) { let message = data?.error ?? "Upload outcome is unknown. Refresh and retry the same file."; try { const body = await error?.context?.json(); message = body?.error ?? message; } catch { /* Preserve safe message. */ } throw new Error(message); }
    return { state: upgradeClubState(data.state), media: data.media };
  }
  const before = localState();
  const state = applyClubCommand(before, { id: actor, email: `${actor}@example.invalid`, verified: true, emailVerified: true, shopUpload: { id: request, path: `${club}/${request}.jpg`, width: photo.width, height: photo.height, bytes: photo.blob.size, created: Date.now() } }, { id: request, type: "shop_image", data: {}, expectedVersion: version });
  memory = state; try { localStorage.setItem(key, JSON.stringify(state)); } catch { /* Memory-only synthetic mode. */ } const previous = previewShopPhotos.get(request); if (previous) URL.revokeObjectURL(previous); previewShopPhotos.set(request, URL.createObjectURL(photo.blob)); window.dispatchEvent(new Event("tti-local-change"));
  return { state: clubView(state, actor), media: request };
}
export function publicShopPhotoUrl(club: string, image: string) { const url = new URL(`${env.VITE_SUPABASE_URL}/functions/v1/club-public`); url.search = new URLSearchParams({ club, image }).toString(); return url.href; }
export async function shopPhoto(club: string, image: string, staff: boolean): Promise<{ url: string; revoke: boolean }> {
  if (!liveMode) return { url: previewShopPhotos.get(image) ?? "", revoke: false };
  if (!staff) return { url: publicShopPhotoUrl(club, image), revoke: false };
  if (!authClient) throw new Error("Sign in first.");
  const { data, error } = await authClient.functions.invoke("club-api", { body: { club, shopImage: image } });
  if (error || !(data instanceof Blob)) throw new Error("Photo preview unavailable.");
  return { url: URL.createObjectURL(data), revoke: true };
}

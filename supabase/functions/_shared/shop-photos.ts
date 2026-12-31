import { execute, load, service } from "./runtime.ts";
import { clubView, may, type Principal } from "./domain/operations.ts";
import { limitedBody, validateShopJpeg } from "./domain/shop-media.ts";
const bucket = "club-shop-media";
const uuid = (value: string) =>
  /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(value);
export async function uploadShopPhoto(request: Request, actor: Principal) {
  const body = await limitedBody(request, 600000);
  const form = await new Request(request.url, {
    method: "POST",
    headers: { "content-type": request.headers.get("content-type")! },
    body,
  }).formData();
  const club = String(form.get("club") ?? ""),
    id = String(form.get("request") ?? ""),
    rawVersion = String(form.get("version") ?? "");
  if (!uuid(club) || !uuid(id) || !/^\d+$/.test(rawVersion))
    throw new Error("Invalid image request.");
  const before = await load(club);
  if (!may(before, actor.id, "shop"))
    throw new Error("shop permission is required.");
  if (before.processed.includes(`${actor.id}:${id}`)) {
    if (!before.shop?.media.some((m) => m.id === id))
      throw new Error(
        "This request identifier was used for another operation.",
      );
    return { state: clubView(before, actor.id, actor.email), media: id };
  }
  if (before.version !== Number(rawVersion))
    throw new Error("Conflict: refresh before uploading.");
  const file = form.get("photo");
  if (!(file instanceof File)) throw new Error("Choose a photo.");
  const photo = validateShopJpeg(
    new Uint8Array(await file.arrayBuffer()),
    file.type,
  );
  const path = `${club}/${id}.jpg`,
    storage = service().storage.from(bucket);
  const { error } = await storage.upload(path, photo.bytes, {
    contentType: "image/jpeg",
    upsert: false,
    cacheControl: "0",
  });
  if (error)
    throw new Error(
      "Photo storage is unavailable. Check the reviewed shop-media migration and bucket configuration.",
    );
  try {
    const state = await execute(
      club,
      {
        ...actor,
        shopUpload: {
          id,
          path,
          width: photo.width,
          height: photo.height,
          bytes: photo.bytes.length,
          created: Date.now(),
        },
      },
      { id, type: "shop_image", data: {}, expectedVersion: Number(rawVersion) },
    );
    return { state, media: id };
  } catch (error) {
    // A response failure does not prove that the SQL transaction failed. Re-read
    // before removing anything; preserve unknown objects for reconciliation.
    let current;
    try {
      current = await load(club);
    } catch {
      throw new Error(
        "Upload outcome is unknown. Refresh before retrying the same request; no photo was deleted.",
      );
    }
    if (current.shop?.media.some((m) => m.id === id && m.path === path)) {
      if (!may(current, actor.id, "shop"))
        throw new Error("shop permission is required.");
      return { state: clubView(current, actor.id, actor.email), media: id };
    }
    await storage.remove([path]);
    throw error;
  }
}
export async function protectedShopPhoto(
  club: string,
  id: string,
  actor: Principal,
) {
  const state = await load(club);
  if (!may(state, actor.id, "shop"))
    throw new Error("shop permission is required.");
  const media = state.shop?.media.find((m) => m.id === id);
  if (!media || !uuid(id) || media.path !== `${club}/${id}.jpg`)
    throw new Error("Photo unavailable.");
  const { data, error } = await service()
    .storage.from(bucket)
    .download(media.path);
  if (error || !data || data.size > 512000)
    throw new Error("Photo unavailable.");
  return data;
}

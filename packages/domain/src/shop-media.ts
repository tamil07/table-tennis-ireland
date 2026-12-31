// Bounded JPEG header validation for server uploads after the browser re-encodes raster input.
export const SHOP_IMAGE_MAX_BYTES = 512000;
export const SHOP_IMAGE_MAX_SIDE = 1600;
export function validateShopJpeg(bytes: Uint8Array, mime: string) {
  const valid = (
    condition: unknown,
    message = "Upload a valid JPEG photo of at most 500 KB and 1600 pixels per side.",
  ) => {
    if (!condition) throw new Error(message);
  };
  valid(
    mime === "image/jpeg" &&
      bytes.length >= 12 &&
      bytes.length <= SHOP_IMAGE_MAX_BYTES,
  );
  valid(
    bytes[0] === 255 &&
      bytes[1] === 216 &&
      bytes[bytes.length - 2] === 255 &&
      bytes[bytes.length - 1] === 217,
  );
  const parts: Uint8Array[] = [bytes.slice(0, 2)];
  let at = 2,
    width = 0,
    height = 0,
    scan = false;
  while (at < bytes.length - 2) {
    const start = at;
    valid(bytes[at++] === 255);
    while (bytes[at] === 255) at++;
    const marker = bytes[at++];
    valid(
      marker !== undefined && marker !== 0 && marker !== 216 && marker !== 217,
    );
    valid(at + 2 <= bytes.length);
    const length = (bytes[at] << 8) | bytes[at + 1];
    valid(length >= 2 && at + length <= bytes.length);
    valid(
      marker !== 194,
      "Use the photo uploader to convert progressive JPEG input before sending.",
    );
    if (marker === 192) {
      valid(length >= 8 && !width);
      height = (bytes[at + 3] << 8) | bytes[at + 4];
      width = (bytes[at + 5] << 8) | bytes[at + 6];
      valid(
        width > 0 &&
          height > 0 &&
          width <= SHOP_IMAGE_MAX_SIDE &&
          height <= SHOP_IMAGE_MAX_SIDE,
      );
    }
    if (marker === 218) {
      valid(width && height);
      // Browser canvas produces a single baseline scan. Reject later segments,
      // including crafted metadata after SOS, rather than retaining unstripped EXIF.
      for (let scanAt = at + length; scanAt < bytes.length - 2; scanAt++)
        if (bytes[scanAt] === 255) {
          const next = bytes[++scanAt];
          valid(next === 0 || (next >= 208 && next <= 215));
        }
      parts.push(bytes.slice(start));
      scan = true;
      break;
    }
    // Remove EXIF (including GPS) and comments before storage. Other colour/codec segments are retained.
    if (marker !== 225 && marker !== 254)
      parts.push(bytes.slice(start, at + length));
    at += length;
  }
  valid(scan && width && height);
  const output = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const p of parts) {
    output.set(p, offset);
    offset += p.length;
  }
  return { bytes: output, width, height };
}
export async function limitedBody(
  request: Request,
  maximum: number,
): Promise<Uint8Array<ArrayBuffer>> {
  const stated = Number(request.headers.get("content-length"));
  if (Number.isFinite(stated) && stated > maximum)
    throw new Error("Request is too large.");
  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const result = await reader.read();
      if (result.done) break;
      size += result.value.length;
      if (size > maximum) {
        await reader.cancel();
        throw new Error("Request is too large.");
      }
      chunks.push(result.value);
    }
  } finally {
    reader.releaseLock();
  }
  const output = new Uint8Array(size);
  let offset = 0;
  for (const c of chunks) {
    output.set(c, offset);
    offset += c.length;
  }
  return output;
}

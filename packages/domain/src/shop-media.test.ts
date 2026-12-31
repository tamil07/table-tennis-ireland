import { describe, expect, it } from "vitest";
import { validateShopJpeg } from "./shop-media";
function jpeg(width = 20, height = 10) {
  return new Uint8Array([
    255,
    216,
    255,
    225,
    0,
    8,
    69,
    120,
    105,
    102,
    0,
    0,
    255,
    192,
    0,
    17,
    8,
    height >> 8,
    height & 255,
    width >> 8,
    width & 255,
    3,
    1,
    17,
    0,
    2,
    17,
    0,
    3,
    17,
    0,
    255,
    218,
    0,
    12,
    3,
    1,
    0,
    2,
    17,
    3,
    17,
    0,
    63,
    0,
    0,
    255,
    217,
  ]);
}
describe("shop photo validation", () => {
  it("checks dimensions and strips EXIF metadata from uploaded JPEG headers", () => {
    const result = validateShopJpeg(jpeg(), "image/jpeg");
    expect(result.width).toBe(20);
    expect(result.height).toBe(10);
    expect(new TextDecoder().decode(result.bytes)).not.toContain("Exif");
  });
  it("rejects SVG, fake MIME, oversized bytes and decompression-sized dimensions", () => {
    expect(() =>
      validateShopJpeg(
        new TextEncoder().encode('<svg onload="alert(1)"/>'),
        "image/jpeg",
      ),
    ).toThrow();
    expect(() => validateShopJpeg(jpeg(), "image/svg+xml")).toThrow();
    expect(() =>
      validateShopJpeg(new Uint8Array(512001), "image/jpeg"),
    ).toThrow();
    expect(() => validateShopJpeg(jpeg(1601), "image/jpeg")).toThrow();
    expect(() => validateShopJpeg(jpeg().slice(0, 15), "image/jpeg")).toThrow();
  });
  it("refuses extra metadata markers inside the encoded scan instead of storing an unstripped location segment", () => {
    const original = jpeg();
    const lateExif = new Uint8Array([
      ...original.slice(0, -2),
      255,
      225,
      0,
      8,
      69,
      120,
      105,
      102,
      0,
      0,
      255,
      217,
    ]);
    expect(() => validateShopJpeg(lateExif, "image/jpeg")).toThrow();
  });
});

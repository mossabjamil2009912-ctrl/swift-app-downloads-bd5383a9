import { describe, expect, it } from "vitest";
import { FIRST_SCREEN_IMAGES } from "@/lib/preload-images";

describe("lightweight media loading", () => {
  it("does not preload videos when the app opens", () => {
    expect(FIRST_SCREEN_IMAGES.some((src) => /\.(mp4|webm|mov)$/i.test(src))).toBe(false);
  });

  it("preloads only the first-screen images instead of the product catalog", () => {
    expect(FIRST_SCREEN_IMAGES).toHaveLength(13);
  });
});

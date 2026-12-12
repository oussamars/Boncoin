import { describe, expect, it } from "vitest";
import imageLoader from "@/lib/image-loader";

describe("imageLoader", () => {
  it("passes local paths through", () => {
    expect(imageLoader({ src: "/images/logo.svg", width: 640 })).toBe("/images/logo.svg");
  });
  it("sizes Unsplash URLs", () => {
    const out = new URL(imageLoader({ src: "https://images.unsplash.com/photo-1?ixid=x", width: 640 }));
    expect(out.searchParams.get("w")).toBe("640");
    expect(out.searchParams.get("q")).toBe("70");
  });
  it("rejects other hosts, including protocol-relative URLs", () => {
    expect(() => imageLoader({ src: "https://evil.example/x.jpg", width: 640 })).toThrow();
    expect(() => imageLoader({ src: "//evil.example/x.jpg", width: 640 })).toThrow();
  });
});

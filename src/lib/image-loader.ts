/**
 * Global next/image loader.
 * - Unsplash CDN URLs: resized by Unsplash (imgix params), served as AVIF/WebP automatically.
 * - Local paths (e.g. future Boncoin photos in /public): served as-is.
 * Any other host is rejected so the app never renders arbitrary remote images.
 */
interface LoaderProps {
  src: string;
  width: number;
  quality?: number;
}

export default function imageLoader({ src, width, quality }: LoaderProps): string {
  // Local paths only: "//host/x" is protocol-relative (remote) and must go through the host check.
  if (src.startsWith("/") && !src.startsWith("//")) return src;
  if (src.startsWith("//")) throw new Error(`Image host not allowed: ${src}`);
  const url = new URL(src);
  if (url.hostname !== "images.unsplash.com") {
    throw new Error(`Image host not allowed: ${url.hostname}`);
  }
  url.searchParams.set("w", String(width));
  url.searchParams.set("q", String(quality ?? 70));
  url.searchParams.set("auto", "format");
  url.searchParams.set("fit", "max");
  return url.toString();
}

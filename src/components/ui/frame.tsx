import Image from "next/image";
import type { CatalogImage } from "@/lib/catalog/types";
import { cx } from "./cx";

interface FrameProps {
  image: CatalogImage | null;
  /** Used for the placeholder label when there is no photo. */
  label: string;
  sizes: string;
  ratio?: "4/5" | "1/1" | "4/3" | "3/2" | "16/9";
  priority?: boolean;
  className?: string;
  imgClassName?: string;
}

const ratios = { "4/5": "aspect-[4/5]", "1/1": "aspect-square", "4/3": "aspect-[4/3]", "3/2": "aspect-[3/2]", "16/9": "aspect-video" };

/**
 * Fixed-ratio image frame on sand (no layout shift). Without a photo it shows an honest placeholder
 * instead of a misleading stock image.
 */
export function Frame({ image, label, sizes, ratio = "4/5", priority, className, imgClassName }: FrameProps) {
  return (
    <div className={cx("relative overflow-hidden rounded-(--radius-frame) bg-sand", ratios[ratio], className)}>
      {image ? (
        <Image
          src={image.url}
          alt={image.alt}
          fill
          sizes={sizes}
          // Next 16: `priority` is deprecated. Above-the-fold photos are preloaded, eager and fetched first.
          preload={priority}
          loading={priority ? "eager" : undefined}
          fetchPriority={priority ? "high" : undefined}
          className={cx("object-cover", imgClassName)}
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-muted">
          <span aria-hidden className="losange text-[1.1rem] bg-sand-deep!" />
          <span className="text-sm leading-snug">
            Photo à venir
            <span className="sr-only"> pour {label}</span>
          </span>
        </div>
      )}
    </div>
  );
}

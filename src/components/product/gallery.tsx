"use client";
import Image from "next/image";
import { useState } from "react";
import type { CatalogImage } from "@/lib/catalog/types";
import { Frame } from "@/components/ui/frame";
import { cx } from "@/components/ui/cx";

export function Gallery({ images, title }: { images: CatalogImage[]; title: string }) {
  const [index, setIndex] = useState(0);
  const current = images[index] ?? null;
  return (
    <div>
      <Frame image={current} label={title} ratio="4/5" priority sizes="(min-width: 1024px) 55vw, (min-width: 768px) 48vw, 100vw" />
      {images.length > 1 && (
        <ul className="mt-3 flex gap-2" aria-label="Autres photos">
          {images.map((img, i) => (
            <li key={img.url}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-current={i === index}
                className={cx("relative block size-16 cursor-pointer overflow-hidden rounded-(--radius-control) bg-sand outline-offset-2", i === index && "outline-2 outline-ink")}
              >
                <Image src={img.url} alt="" fill sizes="64px" className="object-cover" />
                <span className="sr-only">Afficher la photo {i + 1}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-[0.8125rem] text-muted">
        {current ? (
          <>
            Photo d&apos;illustration
            {current.credit?.author && (
              <>
                {" "}: <a href={current.credit.pageUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">{current.credit.author}</a> / Unsplash
              </>
            )}
            . Elle montre le type de produit, pas l&apos;article exact.
          </>
        ) : (
          "Photo non disponible pour ce produit de démonstration."
        )}
      </p>
    </div>
  );
}

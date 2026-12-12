"use client";
import { useEffect } from "react";
import { track, type TrackedEvent } from "@/lib/client/track";

/** Reports once per page display (the server also counts a device once per product and 30 minutes). */
export function TrackOnView({ type, productIds }: { type: TrackedEvent; productIds: string[] }) {
  const key = productIds.join(",");
  useEffect(() => {
    track(type, key.split(","));
  }, [type, key]);
  return null;
}

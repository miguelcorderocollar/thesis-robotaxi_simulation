"use client";

import { useEffect, useRef } from "react";

const OUTLINE_SRC = "/robotaxi-outline.svg";
let warmImage: HTMLImageElement | undefined;

/**
 * Fetch the car outline in the background so it paints the moment Run is
 * pressed. Unlike a <link rel="preload">, this raises no "preloaded but not
 * used" warning when the visitor never runs the model.
 */
export function warmLoadingCar() {
  if (warmImage || typeof Image === "undefined") return;
  warmImage = new Image();
  warmImage.decoding = "async";
  warmImage.src = OUTLINE_SRC;
}

/** Keep the original vector crisp and visible before the moving highlight starts. */
export function LoadingCar({ paused }: { paused: boolean }) {
  const car = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = car.current!;
    const syncVisibility = () =>
      node.toggleAttribute("data-hidden", document.hidden);
    const observer = new IntersectionObserver(([entry]) =>
      node.toggleAttribute("data-offscreen", !entry.isIntersecting),
    );
    observer.observe(node);
    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, []);
  return (
    <div
      ref={car}
      className="loading-car"
      data-paused={paused || undefined}
      aria-hidden="true"
    >
      <img
        src={OUTLINE_SRC}
        alt=""
        width="1848"
        height="559"
        fetchPriority="high"
      />
      <div className="loading-car-scan">
        <span />
      </div>
    </div>
  );
}

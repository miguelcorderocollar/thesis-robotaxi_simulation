"use client";

import { useEffect, useRef } from "react";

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
        src="/robotaxi-outline.svg"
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

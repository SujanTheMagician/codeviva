"use client";

import { useEffect, useRef } from "react";

/** Keeps long code inside a scrolling box, and starts with the highlighted line in view. */
export function CodeScroller({ label, children }: { label: string; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const line = box.current?.querySelector<HTMLElement>(".focus-line");
    if (!box.current || !line) return;
    const offset = line.getBoundingClientRect().top - box.current.getBoundingClientRect().top;
    box.current.scrollTop += offset - box.current.clientHeight / 2;
  }, []);

  return (
    <div ref={box} tabIndex={0} role="region" aria-label={label} className="max-h-[60dvh] overflow-auto lg:max-h-[calc(100dvh-7rem)]">
      {children}
    </div>
  );
}

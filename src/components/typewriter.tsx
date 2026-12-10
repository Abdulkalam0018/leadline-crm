"use client";

import { useEffect, useState } from "react";

/**
 * Reveals text a few characters at a time, so an AI answer reads like it's being written.
 * Shows everything at once for people who prefer reduced motion.
 */
export function Typewriter({ text, speed = 2, className }: { text: string; speed?: number; className?: string }) {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- skip the animation entirely
      setShown(text.length);
      return;
    }
    setShown(0);
    const timer = setInterval(() => {
      setShown((n) => {
        if (n >= text.length) {
          clearInterval(timer);
          return n;
        }
        return n + speed;
      });
    }, 12);
    return () => clearInterval(timer);
  }, [text, speed]);

  const done = shown >= text.length;
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className={done ? "" : "ai-caret"}>
        {text.slice(0, shown)}
      </span>
    </span>
  );
}

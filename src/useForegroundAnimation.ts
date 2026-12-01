import { useCallback, useEffect, useRef } from "react";

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

export function useForegroundAnimation<T extends HTMLElement>(durationMs: number) {
  const target = useRef<T>(null);
  const animation = useRef<Animation | undefined>(undefined);
  const stop = useCallback(() => {
    animation.current?.cancel();
    animation.current = undefined;
  }, []);

  useEffect(() => {
    const preference = window.matchMedia(reducedMotionQuery);
    preference.addEventListener("change", stop);
    document.addEventListener("visibilitychange", stop);
    window.addEventListener("pagehide", stop);
    return () => {
      preference.removeEventListener("change", stop);
      document.removeEventListener("visibilitychange", stop);
      window.removeEventListener("pagehide", stop);
      stop();
    };
  }, [stop]);

  const play = useCallback(
    (keyframes: PropertyIndexedKeyframes) => {
      if (document.hidden || window.matchMedia(reducedMotionQuery).matches) return;
      stop();
      animation.current = target.current?.animate?.(keyframes, {
        duration: durationMs,
        easing: "ease-out",
      });
    },
    [durationMs, stop],
  );

  return { target, play, stop };
}

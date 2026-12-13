import { useEffect } from "react";

export function useWorkoutWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !navigator.wakeLock) return;
    let lock: WakeLockSentinel | undefined;
    let pending = false;
    let disposed = false;

    async function acquire() {
      if (document.hidden || pending || (lock && !lock.released)) return;
      pending = true;
      try {
        const requested = await navigator.wakeLock.request("screen");
        if (disposed || document.hidden) await requested.release();
        else lock = requested;
      } catch {
        // The browser or operating system can deny a screen wake lock.
      } finally {
        pending = false;
      }
    }

    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", acquire);
      if (lock) void lock.release().catch(() => {});
    };
  }, [active]);
}

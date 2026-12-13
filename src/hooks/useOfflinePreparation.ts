import { useEffect, useState } from "react";
import { type Preparation } from "../offline/offline-status";

export function useOfflinePreparation() {
  const [preparation, setPreparation] = useState<Preparation>("pending");

  useEffect(() => {
    const serviceWorkers = navigator.serviceWorker;
    if (!import.meta.env.PROD || !serviceWorkers) {
      setPreparation("failed");
      return;
    }

    let disposed = false;
    let reply: MessagePort | undefined;
    let installing: ServiceWorker | undefined;
    let deadline: number | undefined;

    function report(next: Preparation) {
      if (disposed) return;
      window.clearTimeout(deadline);
      reply?.close();
      reply = undefined;
      setPreparation(next);
    }

    function checkController() {
      const controller = serviceWorkers.controller;
      if (!controller) return;
      reply?.close();
      window.clearTimeout(deadline);
      setPreparation("pending");
      deadline = window.setTimeout(() => report("failed"), 5_000);
      const channel = new MessageChannel();
      reply = channel.port1;
      reply.onmessage = (event) => {
        if (reply === channel.port1) report(event.data === true ? "ready" : "failed");
      };
      try {
        controller.postMessage("kronotto:offline-status", [channel.port2]);
      } catch {
        channel.port2.close();
        report("failed");
      }
    }

    function checkInstall() {
      if (installing?.state === "redundant" && !serviceWorkers.controller) report("failed");
    }

    serviceWorkers.addEventListener("controllerchange", checkController);
    if (serviceWorkers.controller) {
      checkController();
    } else {
      deadline = window.setTimeout(() => report("failed"), 15_000);
      const workerUrl = new URL("service-worker.js", window.location.href);
      void serviceWorkers
        .register(workerUrl, { updateViaCache: "none" })
        .then((registration) => {
          if (disposed) return;
          installing = registration.installing ?? undefined;
          installing?.addEventListener("statechange", checkInstall);
          if (serviceWorkers.controller) checkController();
          else if (!installing && !registration.waiting && !registration.active) report("failed");
          else checkInstall();
        })
        .catch(() => report("failed"));
    }

    return () => {
      disposed = true;
      window.clearTimeout(deadline);
      reply?.close();
      installing?.removeEventListener("statechange", checkInstall);
      serviceWorkers.removeEventListener("controllerchange", checkController);
    };
  }, []);

  return preparation;
}

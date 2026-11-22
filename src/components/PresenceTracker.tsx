"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";

const PING_INTERVAL_MS = 2 * 60 * 1000;
// Au-delà de ce délai sans souris/clavier, on considère la personne absente
// et on arrête de pinger.
const IDLE_AFTER_MS = 5 * 60 * 1000;

// Ping discret qui alimente Agent.lastSeenAt (liste "en ligne" de
// PresenceIndicator). On ne pinge QUE si l'onglet est affiché et que la
// personne a bougé récemment : sinon la base de données (Neon) ne peut
// jamais s'endormir et consomme ses heures de calcul pour rien.
export default function PresenceTracker() {
  const { status } = useSession();

  useEffect(() => {
    if (status !== "authenticated") return;
    let lastActivity = Date.now();
    let lastPing = 0;
    let reloadBaseline: string | null = null;

    function ping() {
      lastPing = Date.now();
      fetch("/api/presence/ping", { method: "POST" })
        .then((res) => (res.ok ? res.json() : null))
        .then((d: { reload?: string } | null) => {
          if (typeof d?.reload !== "string") return;
          // 1er ping = point de départ ; ensuite, si un admin a demandé une
          // actualisation, le marqueur change et on recharge la page.
          if (reloadBaseline === null) reloadBaseline = d.reload;
          else if (d.reload !== reloadBaseline) window.location.reload();
        })
        .catch(() => {});
    }
    function isActive() {
      return document.visibilityState === "visible" && Date.now() - lastActivity < IDLE_AFTER_MS;
    }
    function onActivity() {
      const wasIdle = Date.now() - lastActivity >= IDLE_AFTER_MS;
      lastActivity = Date.now();
      // Retour après une absence : on signale tout de suite qu'on est là.
      if (wasIdle && document.visibilityState === "visible" && Date.now() - lastPing > 30 * 1000) ping();
    }
    function onVisibility() {
      if (document.visibilityState === "visible") onActivity();
    }

    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));
    document.addEventListener("visibilitychange", onVisibility);

    if (document.visibilityState === "visible") ping();
    const id = setInterval(() => {
      if (isActive()) ping();
    }, PING_INTERVAL_MS);

    return () => {
      clearInterval(id);
      events.forEach((e) => window.removeEventListener(e, onActivity));
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [status]);

  return null;
}

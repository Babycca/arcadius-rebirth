"use client";

import { useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { usePathname } from "next/navigation";

const PING_INTERVAL_MS = 2 * 60 * 1000;
// Au-delà de ce délai sans souris/clavier (ou onglet caché), la personne est
// « inactive » : elle reste dans la liste avec un point jaune et « zZz ».
const IDLE_AFTER_MS = 3 * 60 * 1000;
// Pendant l'inactivité, un ping plus espacé (ménage la base de données)…
const IDLE_PING_MS = 4 * 60 * 1000;
// …et au-delà de 10 min sans activité, on arrête : la personne sort de la liste
// (la base de données peut alors s'endormir, comme avant).
const GONE_AFTER_MS = 10 * 60 * 1000;

// Ping discret qui alimente Agent.lastSeenAt (liste "en ligne" de
// PresenceIndicator). On ne pinge QUE si l'onglet est affiché et que la
// personne a bougé récemment : sinon la base de données (Neon) ne peut
// jamais s'endormir et consomme ses heures de calcul pour rien.
export default function PresenceTracker() {
  const { status } = useSession();
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  const lastPingRef = useRef(0);
  const pingRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (status !== "authenticated") return;
    let lastActivity = Date.now();
    let lastPing = 0;
    let sentIdle = false;
    let reloadBaseline: string | null = null;

    function idleNow() {
      return document.visibilityState !== "visible" || Date.now() - lastActivity >= IDLE_AFTER_MS;
    }
    function ping() {
      lastPing = Date.now();
      lastPingRef.current = lastPing;
      sentIdle = idleNow();
      fetch("/api/presence/ping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: pathRef.current, idle: sentIdle }),
      })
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
    function onActivity() {
      lastActivity = Date.now();
      // Retour après une absence : on signale tout de suite qu'on est là.
      if (sentIdle && document.visibilityState === "visible" && Date.now() - lastPing > 5 * 1000) ping();
    }
    function onVisibility() {
      if (document.visibilityState === "visible") onActivity();
    }

    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));
    document.addEventListener("visibilitychange", onVisibility);

    pingRef.current = ping;
    if (document.visibilityState === "visible") ping();
    // Vérifie toutes les 30 s : passage en inactif (ping tout de suite pour
    // afficher le point jaune), pings réguliers, arrêt après 30 min.
    const id = setInterval(() => {
      const idle = idleNow();
      const since = Date.now() - lastPing;
      if (idle && Date.now() - lastActivity > GONE_AFTER_MS) return;
      if (idle !== sentIdle) ping();
      else if (since >= (idle ? IDLE_PING_MS : PING_INTERVAL_MS)) ping();
    }, 30 * 1000);

    return () => {
      clearInterval(id);
      events.forEach((e) => window.removeEventListener(e, onActivity));
      document.removeEventListener("visibilitychange", onVisibility);
      pingRef.current = null;
    };
  }, [status]);

  // Changement de page : on envoie la nouvelle page ~1,5 s après être arrivé
  // (si on enchaîne plusieurs pages vite, seule la dernière est envoyée), et
  // jamais plus d'une fois toutes les 5 s (ménage la base de données).
  const pathTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    pathRef.current = pathname;
    if (pathTimerRef.current) clearTimeout(pathTimerRef.current);
    const send = () => {
      if (!pingRef.current || document.visibilityState !== "visible") return;
      const wait = 5000 - (Date.now() - lastPingRef.current);
      if (wait > 0) pathTimerRef.current = setTimeout(send, wait);
      else pingRef.current();
    };
    pathTimerRef.current = setTimeout(send, 1500);
    return () => {
      if (pathTimerRef.current) clearTimeout(pathTimerRef.current);
    };
  }, [pathname]);

  return null;
}

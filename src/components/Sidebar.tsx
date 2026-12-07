"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import dynamic from "next/dynamic";
import {
  Home,
  LogOut,
  Palette,
  Pencil,
  Menu,
  X,
  Pin,
} from "lucide-react";
import LiveClock from "./LiveClock";
import PersonalizeThemeModal from "./PersonalizeThemeModal";
import ChangePasswordModal from "./ChangePasswordModal";
import { useCanEdit } from "@/lib/use-can-edit";
import { usePermissions } from "@/lib/use-permissions";
import { NAV_ITEMS as NAV } from "@/lib/nav-items";
import ThemeHat from "@/components/ThemeHat";
import ThemeAvatarFrame from "./ThemeAvatarFrame";
import PresenceIndicator from "./PresenceIndicator";
import OptiRailToggle from "./OptiRailToggle";
import Tooltip from "@/components/Tooltip";

type PageVisibilityRow = { href: string; hiddenForAll: boolean; hiddenForAgentIds: string; order: number };

const PAGE_VISIBILITY_CACHE_KEY = "arcadius-page-visibility-cache";

// La Sidebar est remontée à chaque navigation (PageShell est appelé par
// chaque page, pas par un layout partagé) : sans ce cache au niveau du
// module, l'état repartirait de [] à chaque clic et afficherait brièvement
// le menu complet, sans filtrage, avant que le fetch ne revienne. Le
// sessionStorage couvre en plus le cas d'un rechargement complet de page
// (F5), où le module JS lui-même repart de zéro.
let cachedPageVisibility: PageVisibilityRow[] | null = null;

function readCachedPageVisibility(): PageVisibilityRow[] | null {
  if (cachedPageVisibility) return cachedPageVisibility;
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(PAGE_VISIBILITY_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCachedPageVisibility(rows: PageVisibilityRow[]) {
  cachedPageVisibility = rows;
  try {
    sessionStorage.setItem(PAGE_VISIBILITY_CACHE_KEY, JSON.stringify(rows));
  } catch {
    // ignore (stockage indisponible/plein)
  }
}

// Pas de drag-and-drop ici (@dnd-kit n'est chargé qu'à la demande, voir
// SidebarSortableNav plus bas) — un agent sans droit d'édition ne peut de
// toute façon pas réordonner le menu, inutile de lui faire télécharger la
// librairie à chaque page.
function NavItem({
  href,
  icon: Icon,
  label,
  active,
  pinned,
  onTogglePin,
  dupe,
}: {
  href: string;
  icon: typeof Home;
  label: string;
  active: boolean;
  pinned?: boolean;
  onTogglePin?: () => void;
  dupe?: boolean;
}) {
  return (
    <div className={`flex items-center gap-1 group${dupe ? " dg-dupe" : ""}`}>
      <Link
        href={href}
        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all flex-1 min-w-0 ${
          active
            ? "bg-[rgb(var(--brand-500)/0.18)] text-[rgb(var(--brand-400))] font-medium"
            : "text-[rgb(var(--muted))] hover:bg-[rgb(var(--brand-500)/0.1)] hover:text-[rgb(var(--foreground))] hover:shadow-[0_0_16px_rgb(var(--brand-glow)/0.18)]"
        }`}
      >
        <Icon size={17} />
        <span className="truncate">{label}</span>
      </Link>
      {onTogglePin && (
        <Tooltip label={pinned ? "Désépingler" : "Épingler"}>
          <button
            onClick={(e) => {
              e.preventDefault();
              onTogglePin();
            }}
            className={`shrink-0 p-1.5 rounded-lg transition-opacity ${
              pinned
                ? "text-[rgb(var(--brand-400))] opacity-100"
                : "text-[rgb(var(--muted))] opacity-0 group-hover:opacity-100 hover:text-[rgb(var(--brand-400))]"
            }`}
          >
            {pinned ? <Pin size={13} fill="currentColor" /> : <Pin size={13} />}
          </button>
        </Tooltip>
      )}
    </div>
  );
}

// Grade affiché sous le nom en bas du menu (design Glass). Gardé en mémoire
// pour la session : une seule requête, pas à chaque changement de page.
const GRADE_CACHE_KEY = "arcadius-my-grade";
function readCachedGrade(): string {
  if (typeof window === "undefined") return "";
  try {
    return sessionStorage.getItem(GRADE_CACHE_KEY) ?? "";
  } catch {
    return "";
  }
}

const SidebarSortableNav = dynamic(() => import("./SidebarSortableNav"), { ssr: false });

export function Sidebar() {
  const pathname = usePathname();
  const { data: session, update } = useSession();
  const user = session?.user as {
    name?: string;
    role?: string;
    editorMode?: boolean;
    accentColor?: string | null;
    mustChangePassword?: boolean;
    avatarUrl?: string | null;
  } | undefined;
  const [showPersonalize, setShowPersonalize] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pageVisibility, setPageVisibility] = useState<PageVisibilityRow[]>(() => readCachedPageVisibility() ?? []);
  const [pinnedPages, setPinnedPages] = useState<string[]>([]);
  const [grade, setGrade] = useState<string>(() => readCachedGrade());
  const { isAdmin, canEdit } = useCanEdit();
  const { has: hasPermission } = usePermissions();

  useEffect(() => {
    if (user?.mustChangePassword) setShowPassword(true);
  }, [user?.mustChangePassword]);

  // Referme le tiroir mobile automatiquement après un changement de page
  // (sinon il resterait ouvert par-dessus la nouvelle page après un clic).
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    fetch("/api/page-visibility")
      .then((r) => r.json())
      .then((rows: PageVisibilityRow[]) => {
        writeCachedPageVisibility(rows);
        setPageVisibility(rows);
      })
      .catch(() => {});
    if (!readCachedGrade()) {
      fetch("/api/my-profile")
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { grade?: string } | null) => {
          if (!d?.grade) return;
          setGrade(d.grade);
          try {
            sessionStorage.setItem(GRADE_CACHE_KEY, d.grade);
          } catch {
            // ignore
          }
        })
        .catch(() => {});
    }
    fetch("/api/my-pinned-pages")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { pinnedPages?: string[] } | null) => {
        if (d?.pinnedPages) setPinnedPages(d.pinnedPages);
      })
      .catch(() => {});
  }, []);

  async function togglePin(href: string) {
    const next = pinnedPages.includes(href)
      ? pinnedPages.filter((h) => h !== href)
      : [...pinnedPages, href];
    setPinnedPages(next);
    await fetch("/api/my-pinned-pages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pinnedPages: next }),
    }).catch(() => {});
  }

  const orderedNav = (() => {
    const orderMap = new Map(pageVisibility.map((p) => [p.href, p]));
    const sorted = [...NAV].sort((a, b) => {
      const oa = orderMap.get(a.href)?.order ?? NAV.indexOf(a);
      const ob = orderMap.get(b.href)?.order ?? NAV.indexOf(b);
      return oa - ob;
    });
    // Un admin hors mode édition voit le menu comme tout le monde (une page
    // masquée reste masquée) — les pages cachées ne réapparaissent que
    // lorsqu'il active le mode édition, pour gérer leur visibilité sans
    // qu'elles encombrent son quotidien.
    if (isAdmin && canEdit) return sorted;
    const userId = (user as { id?: string } | undefined)?.id;
    return sorted.filter((item) => {
      // Pages réservées (Administration, Archive Comptabilité, Dépenses,
      // Absences, Sanctions, Journal) : la permission dédiée est seule
      // décisionnaire — elle prime sur l'ancien système de visibilité par
      // page (qui les masque par défaut), sans quoi donner la permission à
      // un agent simple ne suffirait pas à faire apparaître le lien.
      if (item.permissionKey) return hasPermission(item.permissionKey);
      const vis = orderMap.get(item.href);
      if (!vis) return true;
      try {
        const ids: string[] = JSON.parse(vis.hiddenForAgentIds || "[]");
        // Masquée pour tous : la liste devient une liste d'exceptions
        // autorisées (accès accordé au cas par cas), au lieu d'une liste
        // d'exclusions — sinon impossible de donner l'accès à un agent
        // précis sans tout rendre visible pour tout le monde.
        if (vis.hiddenForAll) return Boolean(userId && ids.includes(userId));
        if (userId && ids.includes(userId)) return false;
      } catch {
        // ignore
      }
      return true;
    });
  })();

  async function handleReorder(hrefs: string[]) {
    setPageVisibility((ps) => {
      const byHref = new Map(ps.map((p) => [p.href, p]));
      const next = hrefs.map((h, order) => {
        const existing = byHref.get(h);
        return existing ? { ...existing, order } : { href: h, hiddenForAll: false, hiddenForAgentIds: "[]", order };
      });
      writeCachedPageVisibility(next);
      return next;
    });
    await fetch("/api/page-visibility/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hrefs }),
    });
  }

  async function toggleEditorMode() {
    await fetch("/api/editor-mode", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ editorMode: !user?.editorMode }),
    });
    await update();
  }

  return (
    <>
      {/* Barre mobile : la sidebar normale est masquée sous md (768px), sans
          quoi la navigation serait totalement inaccessible en fenêtre
          réduite/overlay FiveM — seul un bouton pour ouvrir le tiroir. */}
      <div className="md:hidden flex items-center justify-between glass m-4 rounded-2xl p-3">
        <div className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/logo.png"
            alt="Arcadius"
            className="w-9 h-9 rounded-xl shrink-0"
            // Logo toujours blanc, avec une lueur de la couleur du site.
            style={{ filter: "drop-shadow(0 0 8px rgb(var(--brand-500) / 0.75)) drop-shadow(0 0 20px rgb(var(--brand-500) / 0.4))" }}
          />
          <span className="font-heading text-lg brand-gradient-text">Arcadius</span>
        </div>
        <button
          onClick={() => setMobileOpen(true)}
          className="text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))] p-1.5"
          aria-label="Ouvrir le menu"
        >
          <Menu size={22} />
        </button>
      </div>

      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 bg-black/60"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`dg-rail fixed md:static inset-y-0 left-0 z-50 w-72 md:w-72 flex flex-col glass m-4 rounded-2xl p-4 gap-1 shrink-0 overflow-y-auto transition-transform duration-300 md:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-[120%]"
        }`}
      >
        <button
          onClick={() => setMobileOpen(false)}
          className="md:hidden self-end text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))] p-1 mb-1"
          aria-label="Fermer le menu"
        >
          <X size={18} />
        </button>
        <div className="dg-brand px-2 pb-4 mb-2 border-b border-white/[0.08] flex flex-col items-center text-center">
          <span className="tdeco-logo relative inline-block mb-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo.png"
              alt="Arcadius"
              className="w-20 h-20 rounded-2xl shrink-0"
              style={{ filter: "drop-shadow(0 0 8px rgb(var(--brand-500) / 0.75)) drop-shadow(0 0 20px rgb(var(--brand-500) / 0.4))" }}
            />
            <ThemeHat />
          </span>
          <span className="dg-open font-heading text-2xl brand-gradient-text">Arcadius</span>
          <p className="dg-open text-xs text-[rgb(var(--muted))] mt-0.5">Agence immobilière</p>
          <div className="dg-open flex flex-col items-center mt-2">
            <LiveClock />
          </div>
        </div>

      <div className="flex-1 flex flex-col gap-1">
        {pinnedPages.length > 0 && (
          <div className="dg-pinned mb-2 pb-2 border-b border-white/[0.08] flex flex-col gap-1">
            <p className="dg-open text-[10px] uppercase tracking-wide text-[rgb(var(--muted))] px-3 mb-0.5">
              Épinglés
            </p>
            {orderedNav
              .filter((item) => pinnedPages.includes(item.href))
              .map(({ href, icon, label }) => {
                const active =
                  href === "/comptabilite/archive" ? pathname.startsWith(href) : pathname === href;
                return (
                  <NavItem
                    key={`pinned-${href}`}
                    href={href}
                    icon={icon}
                    label={label}
                    active={active}
                    pinned
                    onTogglePin={() => togglePin(href)}
                  />
                );
              })}
          </div>
        )}
        {canEdit ? (
          <SidebarSortableNav
            items={orderedNav.map(({ href, icon, label }) => ({
              href,
              icon,
              label,
              active: href === "/comptabilite/archive" ? pathname.startsWith(href) : pathname === href,
              pinned: pinnedPages.includes(href),
            }))}
            canEdit={canEdit}
            onReorder={handleReorder}
          />
        ) : (
          orderedNav.map(({ href, icon, label }) => {
            const active =
              href === "/comptabilite/archive" ? pathname.startsWith(href) : pathname === href;
            return (
              <NavItem
                key={href}
                href={href}
                icon={icon}
                label={label}
                active={active}
                pinned={pinnedPages.includes(href)}
                onTogglePin={() => togglePin(href)}
                dupe={pinnedPages.includes(href)}
              />
            );
          })
        )}
      </div>

      {user && <OptiRailToggle />}

      {user && (
        <div className="dg-foot border-t border-white/[0.08] pt-3 mt-2 flex items-center gap-2 px-1">
          {/* Design Glass : photo + point vert ici (liste « En ligne » au clic). */}
          <PresenceIndicator variant="menu" />
          <Link href="/profil" className="flex items-center gap-2 flex-1 min-w-0 hover:opacity-80 transition-opacity">
            <span className="og-avatar tdeco-front relative shrink-0">
            <div className="w-8 h-8 rounded-full bg-[rgb(var(--brand-500)/0.18)] text-[rgb(var(--brand-400))] flex items-center justify-center text-xs font-medium shrink-0 overflow-hidden">
              {user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.avatarUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                user.name?.[0] ?? "?"
              )}
            </div>
            <ThemeAvatarFrame />
            </span>
            <div className="dg-open flex-1 min-w-0">
              <p className="text-xs font-medium truncate">{user.name}</p>
              {(grade || isAdmin) && (
                <p className="dg-only text-[11px] text-[rgb(var(--muted))] truncate">
                  {[grade, isAdmin ? "Admin" : ""].filter(Boolean).join(" · ")}
                </p>
              )}
            </div>
          </Link>
          {isAdmin && (
            <Tooltip label={canEdit ? "Désactiver le mode édition" : "Activer le mode édition"}>
              <button
                onClick={toggleEditorMode}
                className={`transition-colors p-1 ${
                  canEdit ? "text-[rgb(var(--brand-400))]" : "text-[rgb(var(--muted))] hover:text-[rgb(var(--foreground))]"
                }`}
              >
                <Pencil size={15} />
              </button>
            </Tooltip>
          )}
          <Tooltip label="Personnaliser">
            <button
              onClick={() => setShowPersonalize(true)}
              className="text-[rgb(var(--muted))] hover:text-[rgb(var(--brand-400))] transition-colors p-1"
            >
              <Palette size={15} />
            </button>
          </Tooltip>
          <Tooltip label="Déconnexion">
            <button
              onClick={() => {
                fetch("/api/presence/clear", { method: "POST" }).finally(() =>
                  signOut({ callbackUrl: "/login" })
                );
              }}
              className="text-[rgb(var(--muted))] hover:text-[rgb(var(--danger))] transition-colors p-1"
            >
              <LogOut size={15} />
            </button>
          </Tooltip>
        </div>
      )}

      </aside>

      {showPersonalize && <PersonalizeThemeModal onClose={() => setShowPersonalize(false)} />}
      {showPassword && <ChangePasswordModal onClose={() => setShowPassword(false)} />}
    </>
  );
}

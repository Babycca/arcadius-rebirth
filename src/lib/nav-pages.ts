// Liste canonique des pages gérées par le système de visibilité/ordre du
// menu (Administration → "Pages du menu" et fiche agent). Toute page qui
// doit pouvoir être masquée/réordonnée doit figurer ici — l'API
// /api/page-visibility s'en sert pour compléter les pages qui n'ont pas
// encore de ligne en base (jamais touchées par un admin).
export const NAV_PAGES: { href: string; label: string }[] = [
  { href: "/dashboard", label: "Tableau de bord" },
  { href: "/profil", label: "Mon profil" },
  { href: "/carte-biens-reserves", label: "Carte des biens réservés" },
  { href: "/carte-prix-villas", label: "Carte des prix des villas" },
  { href: "/prix-fixe", label: "Prix fixe" },
  { href: "/tarifs", label: "Tarifs" },
  { href: "/interieurs-possibles", label: "Intérieurs possibles" },
  { href: "/guide-coherences", label: "Guide des cohérences" },
  { href: "/guide-coherences-cayo", label: "Guide des cohérences — Cayo" },
  { href: "/guide-debutant", label: "Guide du débutant" },
  { href: "/estimation", label: "Estimation" },
  { href: "/formulaires", label: "Formulaires" },
  { href: "/mes-messages-prefaits", label: "Mes messages préfaits" },
  { href: "/disponibilites", label: "Disponibilités" },
  { href: "/comptabilite/mes-ventes", label: "Mes ventes" },
  { href: "/comptabilite", label: "Comptabilité" },
  { href: "/comptabilite/depenses", label: "Dépenses" },
  { href: "/comptabilite/archive", label: "Archive Comptabilité" },
  { href: "/administration", label: "Administration" },
];

export const NAV_LABELS: Record<string, string> = Object.fromEntries(NAV_PAGES.map((p) => [p.href, p.label]));

// Pages dont l'accès est décidé par le système de permissions fines (voir
// src/lib/permissions.ts), pas par l'ancienne case à cocher "Pages visibles
// pour ce compte" — cette dernière n'a plus aucun effet dessus, on les
// masque donc de cette liste pour ne pas laisser croire le contraire.
export const PERMISSION_CONTROLLED_HREFS = new Set([
  "/comptabilite/depenses",
  "/comptabilite/archive",
  "/administration",
]);

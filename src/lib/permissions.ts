// Permissions fines accordées au cas par cas à un agent qui n'est pas
// admin — stockées dans Agent.permissionsJson (ex: {"absences":true}).
// Un ADMIN/SUPER_ADMIN a toujours tout, ces permissions ne servent qu'à
// ouvrir un accès ponctuel à un agent simple sur une section précise.
export const PERMISSION_DEFS = [
  // Administration
  { key: "administration", label: "Administration — voir la page, modifier infos/grade d'un agent", group: "Administration" },
  { key: "agentsCreer", label: "Créer de nouveaux comptes agents", group: "Administration" },
  { key: "agentsSupprimer", label: "Désactiver / supprimer définitivement un compte", group: "Administration" },
  { key: "agentsMotDePasse", label: "Régénérer le mot de passe d'un agent", group: "Administration" },
  { key: "grades", label: "Gérer les grades, commissions & primes", group: "Administration" },
  { key: "pagesVisibilite", label: "Gérer la visibilité/l'ordre des pages du menu", group: "Administration" },
  { key: "zonesCategories", label: "Gérer les catégories de la carte des biens réservés", group: "Administration" },
  { key: "zonesCarte", label: "Gérer la carte des zones réservées (dessiner, modifier, supprimer des zones)", group: "Administration" },

  // Comptabilité
  { key: "archiveComptabilite", label: "Voir l'archive Comptabilité", group: "Comptabilité" },
  { key: "rechercheComptabilite", label: "Rechercher dans la comptabilité/les archives", group: "Comptabilité" },
  { key: "archiverCompta", label: "Archiver la comptabilité (clôturer la semaine)", group: "Comptabilité" },
  { key: "archiveSupprimer", label: "Supprimer une semaine archivée", group: "Comptabilité" },
  { key: "depenses", label: "Gérer les dépenses d'entreprise (ajouter/modifier/supprimer)", group: "Comptabilité" },
  { key: "ventesSupprimer", label: "Modifier/supprimer la vente (ou le garage) d'un autre agent", group: "Comptabilité" },
  { key: "ventesAjouter", label: "Ajouter une vente ou un garage sur la fiche d'un autre agent", group: "Comptabilité" },
  { key: "comptaGradesInferieurs", label: "Consulter le détail de la compta des grades en dessous du sien", group: "Comptabilité" },
  { key: "ventesTransferer", label: "Transférer une vente vers un autre agent", group: "Comptabilité" },
  { key: "primes", label: "Activer/désactiver les primes des agents", group: "Comptabilité" },

  // Absences & sanctions
  { key: "absences", label: "Suivi des absences (ajouter/modifier)", group: "Absences & sanctions" },
  { key: "absencesSupprimer", label: "Supprimer une absence", group: "Absences & sanctions" },
  { key: "sanctions", label: "Suivi des sanctions (ajouter/modifier)", group: "Absences & sanctions" },
  { key: "sanctionsSupprimer", label: "Supprimer une sanction", group: "Absences & sanctions" },

  // Disponibilités
  { key: "disponibilites", label: "Gérer les disponibilités des agents (remplir leurs horaires)", group: "Disponibilités" },

  // Journal
  { key: "journal", label: "Voir le journal d'activité", group: "Journal" },
] as const;

export type PermissionKey = (typeof PERMISSION_DEFS)[number]["key"];

export const PERMISSION_GROUPS = [...new Set(PERMISSION_DEFS.map((p) => p.group))];

export function parsePermissions(json: string | null | undefined): Partial<Record<PermissionKey, boolean>> {
  if (!json) return {};
  try {
    return JSON.parse(json);
  } catch {
    return {};
  }
}

export function isAdminRole(role: string | undefined) {
  return role === "ADMIN" || role === "SUPER_ADMIN";
}

// Permission « Gérer la carte des zones réservées » : catégories que l'agent
// peut créer / modifier / supprimer. Rangé dans permissionsJson sous la clé
// « zonesCarteCats » (liste d'identifiants). Absent ou vide = toutes.
export const ZONES_CATS_KEY = "zonesCarteCats";
export function zoneCatsFromPermissions(json: string | null | undefined): string[] | null {
  if (!json) return null;
  try {
    const v = JSON.parse(json)?.[ZONES_CATS_KEY];
    return Array.isArray(v) && v.length ? v.filter((x: unknown): x is string => typeof x === "string") : null;
  } catch {
    return null;
  }
}

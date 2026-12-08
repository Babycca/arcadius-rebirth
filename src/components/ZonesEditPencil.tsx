"use client";

import { useSyncExternalStore } from "react";
import { Pencil, Check } from "lucide-react";
import { zonesEditStore } from "@/lib/zones-edit-store";
import { useCanEdit } from "@/lib/use-can-edit";

// Petit stylo à côté du titre « Carte des biens réservés » : active / coupe la
// modification de la carte (dessiner, déplacer, supprimer des zones).
export default function ZonesEditPencil() {
  const on = useSyncExternalStore(zonesEditStore.subscribe, zonesEditStore.get, () => false);
  const { canEdit: adminEditorMode } = useCanEdit();
  const active = on || adminEditorMode;
  return (
    <button
      type="button"
      onClick={() => zonesEditStore.set(!on)}
      disabled={adminEditorMode}
      title={
        adminEditorMode
          ? "Le mode édition admin est déjà activé"
          : active
            ? "Terminer la modification de la carte"
            : "Modifier la carte"
      }
      className={`zones-pencil ${active ? "on" : ""}`}
    >
      {active ? <Check size={16} /> : <Pencil size={16} />}
      <span>{active ? "Modification…" : "Modifier"}</span>
    </button>
  );
}

// Mode « modifier la carte » activé par le petit stylo à côté du titre de la
// Carte des biens réservés (comptes ayant la permission « Gérer la carte des
// zones réservées »). Partagé entre le stylo (dans le titre) et la carte.
let editing = false;
const listeners = new Set<() => void>();

export const zonesEditStore = {
  get: () => editing,
  set(v: boolean) {
    editing = v;
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

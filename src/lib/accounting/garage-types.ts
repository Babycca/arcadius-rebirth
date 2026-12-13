export const GARAGE_TYPES = ["Garage Bateaux", "Garage Aéronefs", "Garage Hélicoptères"];

// Factures manuelles (enchères, etc.) : saisies par un admin pour un employé.
// Elles sont rangées avec les garages et comptent pareil : dans le CA de
// l'employé, avec 100 % du bénéfice pour l'entreprise. On les reconnaît au
// début de leur type.
export const MANUAL_INVOICE_PREFIX = "Facture : ";

export function isManualInvoice(type: string | null | undefined) {
  return !!type && type.startsWith(MANUAL_INVOICE_PREFIX);
}

/** « Facture : Enchères villa » → « Enchères villa » */
export function manualInvoiceLabel(type: string) {
  return type.slice(MANUAL_INVOICE_PREFIX.length);
}

/** Libellé affiché pour une ligne de garage / facture manuelle. */
export function garageDisplayType(type: string) {
  return isManualInvoice(type) ? `Facture manuelle — ${manualInvoiceLabel(type)}` : type;
}

/** N° d'habitation affiché (les factures manuelles n'en ont pas). */
export function garageDisplayHouse(houseNumber: string | null | undefined) {
  return houseNumber ? `#${houseNumber}` : "—";
}

// Source unique des matières et des tarifs indicatifs (en TND).
// Pour changer un prix ou ajouter une matière, on modifie ce fichier seulement.
export interface MaterialInfo {
  label: string;
  unit: 'kg' | 'L';
  rate: number;
  minQty: number;
}

export const MATERIAL_RATES: Record<string, MaterialInfo> = {
  Plastic:   { label: 'Plastique',    unit: 'kg', rate: 0.8, minQty: 3 },
  Glass:     { label: 'Verre',        unit: 'kg', rate: 0.4, minQty: 5 },
  Cardboard: { label: 'Carton',       unit: 'kg', rate: 0.3, minQty: 5 },
  Oil:       { label: 'Huile usagée', unit: 'L',  rate: 1.5, minQty: 2 },
  Aluminum:  { label: 'Aluminium',    unit: 'kg', rate: 2.5, minQty: 1 },
};
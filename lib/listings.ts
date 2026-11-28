import { MATERIAL_RATES } from './materials';
import { DISTRICT_CENTERS } from './geo';
import { DAYS, TIME_SLOTS, type ListingDTO, type ListingStatus, type NewListingInput } from './types';

// Forme d'une ligne de la table listings (NUMERIC arrive en texte avec pg)
export interface ListingRow {
  id: number;
  material_key: string;
  quantity: string;
  unit: string;
  rate: string;
  gain: string;
  district: string;
  address: string;
  lat: number;
  lng: number;
  slot_day: string;
  slot_time: string;
  owner_name: string;
  owner_phone: string;
  status: ListingStatus;
  created_at: Date;
}

export function rowToListing(row: ListingRow): ListingDTO {
  // Confidentialité : nom, téléphone et adresse cachés tant que le lot n'est pas réservé
  const visible = row.status !== 'En attente';
  const quantity = Number(row.quantity);
  return {
    id: row.id,
    materialKey: row.material_key,
    material: MATERIAL_RATES[row.material_key]?.label ?? row.material_key,
    quantity,
    qty: `${quantity} ${row.unit}`,
    district: row.district,
    address: visible ? row.address : '',
    gain: Number(row.gain),
    slot: `${row.slot_day}, ${row.slot_time}`,
    owner: visible ? row.owner_name : 'Particulier (masqué)',
    phone: visible ? row.owner_phone : '',
    status: row.status,
    lat: row.lat,
    lng: row.lng,
    createdAt: row.created_at.toISOString(),
  };
}

type Validation = { ok: true; value: NewListingInput } | { ok: false; error: string };
const fail = (error: string): Validation => ({ ok: false, error });

// Ne jamais faire confiance au navigateur : on revérifie tout ici
export function validateNewListing(body: unknown): Validation {
  if (typeof body !== 'object' || body === null) return fail('Requête invalide.');
  const b = body as Record<string, unknown>;

  const materialKey = String(b.materialKey ?? '');
  if (!Object.hasOwn(MATERIAL_RATES, materialKey)) return fail('Matière inconnue.');
  const mat = MATERIAL_RATES[materialKey];

  const quantity = Number(b.quantity);
  if (!Number.isFinite(quantity) || quantity < mat.minQty || quantity > 500) {
    return fail(`Quantité invalide : entre ${mat.minQty} et 500 ${mat.unit} pour ${mat.label}.`);
  }

  const district = String(b.district ?? '');
  if (!Object.hasOwn(DISTRICT_CENTERS, district)) return fail('Gouvernorat invalide.');

  const day = String(b.day ?? '');
  const time = String(b.time ?? '');
  if (!DAYS.includes(day) || !TIME_SLOTS.includes(time)) return fail('Créneau invalide.');

  const ownerName = String(b.ownerName ?? '').trim();
  if (ownerName.length < 2 || ownerName.length > 80) return fail('Nom invalide (2 à 80 caractères).');

  const ownerPhone = String(b.ownerPhone ?? '').replace(/\s/g, '');
  if (!/^(\+216)?\d{8}$/.test(ownerPhone)) return fail('Téléphone invalide (ex : +216 22 345 678).');

  const address = String(b.address ?? '').trim().slice(0, 200);

  return { ok: true, value: { materialKey, quantity, district, address, day, time, ownerName, ownerPhone } };
}
import { MATERIAL_RATES } from './materials';
import { DISTRICT_CENTERS } from './geo';
import { DAYS, TIME_SLOTS, type ListingDTO, type ListingStatus, type NewListingInput } from './types';

// Requête de base : chaque annonce avec le nom et le téléphone de son propriétaire
export const LISTING_SELECT = `
  SELECT l.*, u.name AS owner_name, u.phone AS owner_phone
    FROM listings l
    JOIN users u ON u.id = l.owner_id`;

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
  status: ListingStatus;
  created_at: Date;
  owner_id: number;
  collector_id: number | null;
  owner_name: string;
  owner_phone: string;
}

// viewerId = l'utilisateur connecté qui regarde (ou null)
export function rowToListing(row: ListingRow, viewerId: number | null): ListingDTO {
  const isMine = viewerId !== null && row.owner_id === viewerId;
  const bookedByMe = viewerId !== null && row.collector_id === viewerId;
  const canSeeContact = isMine || bookedByMe; // seuls le propriétaire et SON collecteur
  const quantity = Number(row.quantity);

  return {
    id: row.id,
    materialKey: row.material_key,
    material: MATERIAL_RATES[row.material_key]?.label ?? row.material_key,
    quantity,
    qty: `${quantity} ${row.unit}`,
    district: row.district,
    address: canSeeContact ? row.address : '',
    gain: Number(row.gain),
    slot: `${row.slot_day}, ${row.slot_time}`,
    owner: canSeeContact ? row.owner_name : 'Particulier (masqué)',
    phone: canSeeContact ? row.owner_phone : '',
    status: row.status,
    lat: row.lat,
    lng: row.lng,
    createdAt: row.created_at.toISOString(),
    isMine,
    bookedByMe,
  };
}

type Validation = { ok: true; value: NewListingInput } | { ok: false; error: string };
const fail = (error: string): Validation => ({ ok: false, error });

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

  const address = String(b.address ?? '').trim().slice(0, 200);

  return { ok: true, value: { materialKey, quantity, district, address, day, time } };
}
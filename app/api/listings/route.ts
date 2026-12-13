import { NextResponse, connection } from 'next/server';
import { pool } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { jsonError } from '@/lib/http';
import { LISTING_SELECT, rowToListing, validateNewListing, type ListingRow } from '@/lib/listings';
import { MATERIAL_RATES } from '@/lib/materials';
import { DISTRICT_CENTERS, jitter } from '@/lib/geo';

// GET : tout le monde peut voir les annonces, mais les contacts sont filtrés selon qui regarde
export async function GET() {
  await connection();
  const user = await getCurrentUser();
  const { rows } = await pool.query<ListingRow>(`${LISTING_SELECT} ORDER BY l.created_at DESC`);
  return NextResponse.json(rows.map((row) => rowToListing(row, user?.id ?? null)));
}

// POST : seulement un foyer connecté
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return jsonError('Connectez-vous pour publier une annonce.', 401);
  if (user.role !== 'foyer') return jsonError('Seuls les comptes Foyer / Commerce peuvent publier.', 403);

  const result = validateNewListing(await request.json().catch(() => null));
  if (!result.ok) return jsonError(result.error, 400);

  const v = result.value;
  const mat = MATERIAL_RATES[v.materialKey];
  const gain = Math.round(v.quantity * mat.rate * 100) / 100;
  const [lat, lng] = jitter(DISTRICT_CENTERS[v.district]);

  const { rows } = await pool.query<{ id: number }>(
    `INSERT INTO listings
       (material_key, quantity, unit, rate, gain, district, address, lat, lng, slot_day, slot_time, owner_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
     RETURNING id`,
    [v.materialKey, v.quantity, mat.unit, mat.rate, gain, v.district, v.address, lat, lng, v.day, v.time, user.id],
  );

  return NextResponse.json({ id: rows[0].id }, { status: 201 });
}
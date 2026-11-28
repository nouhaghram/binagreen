import { NextResponse, connection } from 'next/server';
import { pool } from '@/lib/db';
import { rowToListing, validateNewListing, type ListingRow } from '@/lib/listings';
import { MATERIAL_RATES } from '@/lib/materials';
import { DISTRICT_CENTERS, jitter } from '@/lib/geo';

// GET /api/listings
export async function GET() {
  await connection(); // force une lecture fraîche à chaque requête (pas de cache)
  const { rows } = await pool.query<ListingRow>('SELECT * FROM listings ORDER BY created_at DESC');
  return NextResponse.json(rows.map(rowToListing));
}

// POST /api/listings
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const result = validateNewListing(body);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });

  const v = result.value;
  const mat = MATERIAL_RATES[v.materialKey];
  const gain = Math.round(v.quantity * mat.rate * 100) / 100; // le gain est calculé par le serveur
  const [lat, lng] = jitter(DISTRICT_CENTERS[v.district]);

  // $1, $2... = requête paramétrée : protège contre l'injection SQL
  const { rows } = await pool.query<ListingRow>(
    `INSERT INTO listings
       (material_key, quantity, unit, rate, gain, district, address, lat, lng, slot_day, slot_time, owner_name, owner_phone)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
     RETURNING *`,
    [v.materialKey, v.quantity, mat.unit, mat.rate, gain, v.district, v.address, lat, lng, v.day, v.time, v.ownerName, v.ownerPhone],
  );

  return NextResponse.json(rowToListing(rows[0]), { status: 201 });
}
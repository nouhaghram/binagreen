import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { rowToListing, type ListingRow } from '@/lib/listings';

// Transitions de statut autorisées
const TRANSITIONS = {
  book:     { from: 'En attente', to: 'Réservé',    extra: 'booked_at = now()' },
  complete: { from: 'Réservé',    to: 'Collecté',   extra: 'collected_at = now()' },
  cancel:   { from: 'Réservé',    to: 'En attente', extra: 'booked_at = NULL' },
} as const;

type Ctx = { params: Promise<{ id: string }> };

function parseId(raw: string) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

async function currentStatus(id: number) {
  const { rows } = await pool.query<{ status: string }>('SELECT status FROM listings WHERE id = $1', [id]);
  return rows[0]?.status ?? null;
}

// PATCH /api/listings/:id   body : { "action": "book" | "complete" | "cancel" }
export async function PATCH(request: Request, { params }: Ctx) {
  const id = parseId((await params).id);
  if (!id) return NextResponse.json({ error: 'Identifiant invalide.' }, { status: 400 });

  const body = await request.json().catch(() => null);
  const action = String(body?.action ?? '');
  if (!Object.hasOwn(TRANSITIONS, action)) {
    return NextResponse.json({ error: 'Action inconnue.' }, { status: 400 });
  }
  const t = TRANSITIONS[action as keyof typeof TRANSITIONS];

  // "AND status = $3" : si deux collecteurs réservent en même temps, un seul gagne
  const { rows } = await pool.query<ListingRow>(
    `UPDATE listings SET status = $1, ${t.extra} WHERE id = $2 AND status = $3 RETURNING *`,
    [t.to, id, t.from],
  );

  if (rows.length === 0) {
    const status = await currentStatus(id);
    if (!status) return NextResponse.json({ error: 'Annonce introuvable.' }, { status: 404 });
    return NextResponse.json({ error: `Action impossible : l'annonce est « ${status} ».` }, { status: 409 });
  }
  return NextResponse.json(rowToListing(rows[0]));
}

// DELETE /api/listings/:id
export async function DELETE(_request: Request, { params }: Ctx) {
  const id = parseId((await params).id);
  if (!id) return NextResponse.json({ error: 'Identifiant invalide.' }, { status: 400 });

  const { rowCount } = await pool.query(
    `DELETE FROM listings WHERE id = $1 AND status <> 'Réservé'`,
    [id],
  );

  if (rowCount === 0) {
    const status = await currentStatus(id);
    if (!status) return NextResponse.json({ error: 'Annonce introuvable.' }, { status: 404 });
    return NextResponse.json({ error: 'Annulez d’abord la réservation avant de supprimer.' }, { status: 409 });
  }
  return NextResponse.json({ ok: true });
}
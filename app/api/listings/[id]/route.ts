import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';
import { jsonError } from '@/lib/http';
import { LISTING_SELECT, type ListingRow } from '@/lib/listings';

type Ctx = { params: Promise<{ id: string }> };

function parseId(raw: string) {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

async function findListing(id: number) {
  const { rows } = await pool.query<ListingRow>(`${LISTING_SELECT} WHERE l.id = $1`, [id]);
  return rows[0] ?? null;
}

// PATCH /api/listings/:id   body : { "action": "book" | "complete" | "cancel" }
export async function PATCH(request: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return jsonError('Connectez-vous pour continuer.', 401);

  const id = parseId((await params).id);
  if (!id) return jsonError('Identifiant invalide.', 400);

  const body = await request.json().catch(() => null);
  const action = String(body?.action ?? '');

  const listing = await findListing(id);
  if (!listing) return jsonError('Annonce introuvable.', 404);

  let sql: string;
  let values: unknown[];

  if (action === 'book') {
    // Réserver : seulement un collecteur
    if (user.role !== 'collecteur') return jsonError('Seuls les collecteurs peuvent réserver.', 403);
    sql = `UPDATE listings SET status = 'Réservé', collector_id = $2, booked_at = now()
            WHERE id = $1 AND status = 'En attente'`;
    values = [id, user.id];
  } else if (action === 'complete') {
    // Valider la collecte : seulement le collecteur qui a réservé
    if (listing.collector_id !== user.id) {
      return jsonError('Seul le collecteur qui a réservé peut valider la collecte.', 403);
    }
    sql = `UPDATE listings SET status = 'Collecté', collected_at = now()
            WHERE id = $1 AND status = 'Réservé' AND collector_id = $2`;
    values = [id, user.id];
  } else if (action === 'cancel') {
    // Annuler : le collecteur qui a réservé, ou le propriétaire
    if (listing.collector_id !== user.id && listing.owner_id !== user.id) {
      return jsonError('Vous ne pouvez pas annuler cette réservation.', 403);
    }
    sql = `UPDATE listings SET status = 'En attente', collector_id = NULL, booked_at = NULL
            WHERE id = $1 AND status = 'Réservé' AND (collector_id = $2 OR owner_id = $2)`;
    values = [id, user.id];
  } else {
    return jsonError('Action inconnue.', 400);
  }

  // La condition sur le statut dans le WHERE empêche deux actions simultanées contradictoires
  const { rowCount } = await pool.query(sql, values);
  if (rowCount === 0) return jsonError(`Action impossible : l'annonce est « ${listing.status} ».`, 409);

  return NextResponse.json({ ok: true });
}

// DELETE /api/listings/:id : seulement le propriétaire, et pas pendant une réservation
export async function DELETE(_request: Request, { params }: Ctx) {
  const user = await getCurrentUser();
  if (!user) return jsonError('Connectez-vous pour continuer.', 401);

  const id = parseId((await params).id);
  if (!id) return jsonError('Identifiant invalide.', 400);

  const listing = await findListing(id);
  if (!listing) return jsonError('Annonce introuvable.', 404);
  if (listing.owner_id !== user.id) return jsonError('Vous ne pouvez supprimer que vos propres annonces.', 403);
  if (listing.status === 'Réservé') return jsonError('Annulez d’abord la réservation avant de supprimer.', 409);

  await pool.query(`DELETE FROM listings WHERE id = $1 AND owner_id = $2 AND status <> 'Réservé'`, [id, user.id]);
  return NextResponse.json({ ok: true });
}
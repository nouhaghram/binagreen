import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { createSession, hashPassword } from '@/lib/auth';
import { jsonError } from '@/lib/http';
import type { PublicUser } from '@/lib/types';

export async function POST(request: Request) {
  const b = (await request.json().catch(() => null)) ?? {};

  const name = String(b.name ?? '').trim();
  const email = String(b.email ?? '').trim().toLowerCase();
  const phone = String(b.phone ?? '').replace(/\s/g, '');
  const password = String(b.password ?? '');
  const role = String(b.role ?? '');

  if (name.length < 2 || name.length > 80) return jsonError('Nom invalide (2 à 80 caractères).', 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonError('Email invalide.', 400);
  if (!/^(\+216)?\d{8}$/.test(phone)) return jsonError('Téléphone invalide (ex : +216 22 345 678).', 400);
  if (password.length < 8) return jsonError('Le mot de passe doit contenir au moins 8 caractères.', 400);
  if (role !== 'foyer' && role !== 'collecteur') return jsonError('Rôle invalide.', 400);

  try {
    const { rows } = await pool.query<PublicUser>(
      `INSERT INTO users (name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, phone, role`,
      [name, email, phone, await hashPassword(password), role],
    );
    await createSession(rows[0].id);
    return NextResponse.json(rows[0], { status: 201 });
  } catch (e) {
    // 23505 = violation de contrainte UNIQUE (email déjà utilisé)
    if ((e as { code?: string }).code === '23505') {
      return jsonError('Un compte existe déjà avec cet email.', 409);
    }
    throw e;
  }
}
import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { createSession, verifyPassword } from '@/lib/auth';
import { jsonError } from '@/lib/http';
import type { PublicUser } from '@/lib/types';

export async function POST(request: Request) {
  const b = (await request.json().catch(() => null)) ?? {};
  const email = String(b.email ?? '').trim().toLowerCase();
  const password = String(b.password ?? '');

  const { rows } = await pool.query<PublicUser & { password_hash: string }>(
    'SELECT id, name, email, phone, role, password_hash FROM users WHERE email = $1',
    [email],
  );
  const user = rows[0];

  // Même message dans les deux cas : on ne révèle pas si l'email existe
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    return jsonError('Email ou mot de passe incorrect.', 401);
  }

  await createSession(user.id);
  return NextResponse.json({ id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role });
}
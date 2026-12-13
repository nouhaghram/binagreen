import { cookies } from 'next/headers';
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { pool } from './db';
import type { PublicUser } from './types';

const scryptAsync = promisify(scrypt) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>;

const COOKIE_NAME = 'bina_session';
const SESSION_DAYS = 30;

// ---------- Mots de passe ----------

// Résultat : "scrypt$<sel>$<empreinte>". Le sel aléatoire rend chaque empreinte unique.
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [algo, saltHex, hashHex] = stored.split('$');
  if (algo !== 'scrypt' || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = await scryptAsync(password, Buffer.from(saltHex, 'hex'), expected.length);
  return timingSafeEqual(actual, expected); // comparaison à temps constant
}

// ---------- Sessions ----------

// On ne stocke en base que l'empreinte du jeton : si la base fuite, les cookies restent inutilisables
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

export async function createSession(userId: number) {
  const token = randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await pool.query('INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, $3)', [
    hashToken(token),
    userId,
    expires,
  ]);

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,                                // illisible par le JavaScript de la page
    sameSite: 'lax',                               // protège contre les requêtes venant d'autres sites
    secure: process.env.NODE_ENV === 'production', // HTTPS obligatoire en production
    path: '/',
    expires,
  });
}

export async function getCurrentUser(): Promise<PublicUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const { rows } = await pool.query<PublicUser>(
    `SELECT u.id, u.name, u.email, u.phone, u.role
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id = $1 AND s.expires_at > now()`,
    [hashToken(token)],
  );
  return rows[0] ?? null;
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (token) await pool.query('DELETE FROM sessions WHERE id = $1', [hashToken(token)]);
  store.delete(COOKIE_NAME);
}
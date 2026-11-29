import { Pool } from 'pg';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL manquant : vérifiez le fichier .env.local');
}

// En développement, Next recharge les fichiers à chaque modification :
// on garde le pool dans globalThis pour ne pas ouvrir des dizaines de connexions.
const globalForDb = globalThis as unknown as { pgPool?: Pool };

export const pool = globalForDb.pgPool ?? new Pool({ connectionString: process.env.DATABASE_URL });

if (process.env.NODE_ENV !== 'production') globalForDb.pgPool = pool;
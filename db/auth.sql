SET client_encoding = 'UTF8';

-- Comptes
CREATE TABLE IF NOT EXISTS users (
  id             SERIAL PRIMARY KEY,
  name           TEXT        NOT NULL,
  email          TEXT        NOT NULL UNIQUE,      -- stocké en minuscules
  phone          TEXT        NOT NULL,
  password_hash  TEXT        NOT NULL,             -- jamais le mot de passe en clair
  role           TEXT        NOT NULL CHECK (role IN ('foyer', 'collecteur')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Sessions de connexion (une ligne = un navigateur connecté)
CREATE TABLE IF NOT EXISTS sessions (
  id          TEXT        PRIMARY KEY,             -- empreinte SHA-256 du jeton du cookie
  user_id     INTEGER     NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions (user_id);

-- Les annonces actuelles n'ont pas de propriétaire : on vide la table
TRUNCATE listings RESTART IDENTITY;

-- Chaque annonce appartient à un foyer, et peut être réservée par un collecteur.
-- Le nom et le téléphone viennent maintenant du compte (table users).
ALTER TABLE listings
  ADD COLUMN IF NOT EXISTS owner_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS collector_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  DROP COLUMN IF EXISTS owner_name,
  DROP COLUMN IF EXISTS owner_phone;

CREATE INDEX IF NOT EXISTS idx_listings_owner     ON listings (owner_id);
CREATE INDEX IF NOT EXISTS idx_listings_collector ON listings (collector_id);
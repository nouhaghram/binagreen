SET client_encoding = 'UTF8';

CREATE TABLE IF NOT EXISTS listings (
  id            SERIAL PRIMARY KEY,
  material_key  TEXT          NOT NULL,                 -- 'Plastic', 'Oil'... (clé de lib/materials.ts)
  quantity      NUMERIC(8,2)  NOT NULL CHECK (quantity > 0),
  unit          TEXT          NOT NULL CHECK (unit IN ('kg', 'L')),
  rate          NUMERIC(6,2)  NOT NULL CHECK (rate >= 0),  -- tarif figé au moment de la publication
  gain          NUMERIC(8,2)  NOT NULL,
  district      TEXT          NOT NULL CHECK (district IN ('Tunis', 'Ariana', 'Ben Arous', 'Manouba')),
  address       TEXT          NOT NULL DEFAULT '',
  lat           DOUBLE PRECISION NOT NULL,
  lng           DOUBLE PRECISION NOT NULL,
  slot_day      TEXT          NOT NULL,
  slot_time     TEXT          NOT NULL,
  owner_name    TEXT          NOT NULL,
  owner_phone   TEXT          NOT NULL,
  status        TEXT          NOT NULL DEFAULT 'En attente'
                CHECK (status IN ('En attente', 'Réservé', 'Collecté')),
  created_at    TIMESTAMPTZ   NOT NULL DEFAULT now(),
  booked_at     TIMESTAMPTZ,
  collected_at  TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_listings_status ON listings (status);
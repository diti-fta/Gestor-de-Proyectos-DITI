-- Agrega las Secretarías responsables a los proyectos.
-- Correr una vez en el SQL Editor de Neon, en cada base (DITI y Decanato).
-- Es aditiva: la app anterior sigue funcionando después de correrla.

ALTER TABLE projects
  ADD COLUMN IF NOT EXISTS secretarias text[] NOT NULL DEFAULT '{}';

CREATE TABLE IF NOT EXISTS secretarias (
  id         serial PRIMARY KEY,
  nombre     text        NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

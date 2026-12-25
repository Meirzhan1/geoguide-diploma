-- GEO-30: initial pilot schema from diagrams/pa2/data.dot.
-- Apply once to an empty PostgreSQL database with PostGIS available.
BEGIN;

CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE place (
    id uuid PRIMARY KEY,
    name_en text NOT NULL CHECK (btrim(name_en) <> ''),
    name_ru text NOT NULL CHECK (btrim(name_ru) <> ''),
    name_kk text,
    category text NOT NULL CHECK (btrim(category) <> ''),
    status text NOT NULL DEFAULT 'draft' CHECK (btrim(status) <> ''),
    coordinates geography(Point, 4326) NOT NULL,
    opening_hours jsonb,
    summary text NOT NULL CHECK (btrim(summary) <> '')
);

CREATE TABLE passage (
    id uuid PRIMARY KEY,
    place_id uuid NOT NULL REFERENCES place(id) ON DELETE RESTRICT,
    language varchar(2) NOT NULL CHECK (language IN ('en', 'ru', 'kk')),
    body text NOT NULL CHECK (btrim(body) <> ''),
    source_ref text NOT NULL CHECK (btrim(source_ref) <> ''),
    verified_on date NOT NULL
);

CREATE TABLE reference_image (
    id uuid PRIMARY KEY,
    place_id uuid NOT NULL REFERENCES place(id) ON DELETE RESTRICT,
    file_path text NOT NULL CHECK (btrim(file_path) <> ''),
    viewpoint text,
    licence text NOT NULL CHECK (btrim(licence) <> '')
);

CREATE INDEX place_coordinates_gist_idx ON place USING gist (coordinates);
CREATE INDEX passage_place_language_idx ON passage (place_id, language);

-- Add reference_image.embedding in a later migration once the model and vector dimension are fixed.
COMMIT;

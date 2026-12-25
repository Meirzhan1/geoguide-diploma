-- GEO-30: repeatable constraint check. All fixture rows are rolled back.
\set ON_ERROR_STOP on
BEGIN;

INSERT INTO place (id, name_en, name_ru, category, coordinates, summary)
VALUES (
    '10000000-0000-0000-0000-000000000001',
    'Synthetic place', 'Тестовое место', 'test',
    ST_SetSRID(ST_MakePoint(79.08, 43.35), 4326)::geography,
    'Synthetic fixture, not visitor information.'
);

INSERT INTO passage (id, place_id, language, body, source_ref, verified_on)
VALUES (
    '00000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000001',
    'en', 'Synthetic check passage.', 'https://example.org/test-fixture', DATE '2026-12-25'
);

INSERT INTO reference_image (id, place_id, file_path, viewpoint, licence)
VALUES (
    '00000000-0000-0000-0000-000000000002',
    '10000000-0000-0000-0000-000000000001',
    'fixtures/synthetic.jpg', 'test', 'synthetic fixture'
);

DO $$
BEGIN
    BEGIN
        INSERT INTO passage (id, place_id, language, body, source_ref, verified_on)
        VALUES ('00000000-0000-0000-0000-000000000003',
                '00000000-0000-0000-0000-000000000000',
                'en', 'Orphan passage.', 'https://example.org/test-fixture', CURRENT_DATE);
        RAISE EXCEPTION 'orphan passage was accepted';
    EXCEPTION WHEN foreign_key_violation THEN
        NULL;
    END;

    BEGIN
        INSERT INTO reference_image (id, place_id, file_path, licence)
        VALUES ('00000000-0000-0000-0000-000000000004',
                '00000000-0000-0000-0000-000000000000',
                'fixtures/orphan.jpg', 'synthetic fixture');
        RAISE EXCEPTION 'orphan image was accepted';
    EXCEPTION WHEN foreign_key_violation THEN
        NULL;
    END;

    BEGIN
        INSERT INTO passage (id, place_id, language, body, source_ref, verified_on)
        VALUES ('00000000-0000-0000-0000-000000000005',
                '10000000-0000-0000-0000-000000000001',
                'en', 'Blank source.', '   ', CURRENT_DATE);
        RAISE EXCEPTION 'blank source was accepted';
    EXCEPTION WHEN check_violation THEN
        NULL;
    END;

    BEGIN
        INSERT INTO passage (id, place_id, language, body, source_ref, verified_on)
        VALUES ('00000000-0000-0000-0000-000000000006',
                '10000000-0000-0000-0000-000000000001',
                'en', 'Missing date.', 'https://example.org/test-fixture', NULL);
        RAISE EXCEPTION 'missing verification date was accepted';
    EXCEPTION WHEN not_null_violation THEN
        NULL;
    END;
END
$$;

SELECT 'GEO-30 constraint check passed' AS result;
ROLLBACK;

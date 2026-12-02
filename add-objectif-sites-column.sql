-- ============================================================
-- Objectif d'un site du catalogue : SEO / E-Réputation / GEO
-- À exécuter dans l'éditeur SQL de Supabase (Dashboard > SQL Editor).
-- Le script est idempotent : on peut le relancer sans risque.
-- ============================================================

-- 1. Ajouter la colonne (NULL = non renseigné, pour ne pas requalifier
--    d'office les sites déjà présents dans le catalogue)
ALTER TABLE sites
ADD COLUMN IF NOT EXISTS objectif VARCHAR(20) DEFAULT NULL;

-- 2. Contraindre les valeurs autorisées
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'sites_objectif_check'
    ) THEN
        ALTER TABLE sites
        ADD CONSTRAINT sites_objectif_check
        CHECK (objectif IN ('SEO', 'E-Réputation', 'GEO') OR objectif IS NULL);
    END IF;
END $$;

-- 3. Index partiel pour filtrer par objectif
CREATE INDEX IF NOT EXISTS idx_sites_objectif
ON sites(objectif)
WHERE objectif IS NOT NULL;

COMMENT ON COLUMN sites.objectif IS
'Usage prévu du site : SEO, E-Réputation ou GEO';

-- 4. Vérification
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'sites' AND column_name = 'objectif';

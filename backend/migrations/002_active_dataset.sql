CREATE TABLE IF NOT EXISTS hawky_datasets (
    subject text PRIMARY KEY,
    document jsonb NOT NULL,
    uploaded_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE hawky_decisions ADD COLUMN IF NOT EXISTS dataset_uploaded_at timestamptz;
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conrelid = 'hawky_decisions'::regclass AND conname = 'hawky_decisions_finding_allowed'
    ) THEN
        ALTER TABLE hawky_decisions DROP CONSTRAINT IF EXISTS hawky_decisions_finding_check;
        ALTER TABLE hawky_decisions ADD CONSTRAINT hawky_decisions_finding_allowed
            CHECK (finding IN ('fit', 'capacity', 'listing', 'marketplace', 'colour', 'bracketing'));
    END IF;
END $$;

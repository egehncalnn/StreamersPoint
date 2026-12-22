ALTER TABLE reviews ADD COLUMN evidence jsonb, ADD COLUMN outcome text, ADD COLUMN decided_at timestamptz;
--> statement-breakpoint
ALTER TABLE campaigns ADD COLUMN feedback text, ADD COLUMN revision integer NOT NULL DEFAULT 0;
--> statement-breakpoint
CREATE TABLE campaign_drafts (
 id uuid PRIMARY KEY,
 brand text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 data jsonb NOT NULL,
 revision integer NOT NULL DEFAULT 1,
 modified timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX drafts_by_owner ON campaign_drafts(brand,modified);
--> statement-breakpoint
CREATE UNIQUE INDEX pending_brand_request ON reviews(owner) WHERE kind='verification' AND evidence IS NOT NULL AND decision IS NULL;
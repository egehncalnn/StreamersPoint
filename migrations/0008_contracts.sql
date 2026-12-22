ALTER TABLE revisions ADD COLUMN rate integer CHECK(rate BETWEEN 0 AND 10000);
--> statement-breakpoint
UPDATE revisions r SET rate=coalesce((SELECT commission FROM payments WHERE deal=r.deal),(SELECT commission FROM settings WHERE id=1));
--> statement-breakpoint
ALTER TABLE revisions ALTER COLUMN rate SET NOT NULL;
--> statement-breakpoint
ALTER TABLE payments ADD COLUMN funded timestamptz, ADD COLUMN voided timestamptz, ADD COLUMN version integer NOT NULL DEFAULT 0;
--> statement-breakpoint
UPDATE payments SET funded=created WHERE paid IS NOT NULL OR EXISTS (SELECT 1 FROM deliverables d WHERE d.deal=payments.deal);
--> statement-breakpoint
ALTER TABLE payments ADD CONSTRAINT settlement_state CHECK(paid IS NULL OR (funded IS NOT NULL AND voided IS NULL));
--> statement-breakpoint
CREATE TABLE agreement_log (
 id serial PRIMARY KEY, deal uuid NOT NULL REFERENCES contracts(deal) ON DELETE CASCADE,
 actor text REFERENCES users(id) ON DELETE SET NULL, kind text NOT NULL, note text, proof text,
 created timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX agreement_timeline ON agreement_log(deal,id);
--> statement-breakpoint
INSERT INTO agreement_log(deal,kind,note,proof,created) SELECT deal,'proof',note,proof,submitted FROM deliverables;
--> statement-breakpoint
CREATE UNIQUE INDEX active_claim ON reviews(deal) WHERE kind='dispute' AND decision IS NULL;
--> statement-breakpoint
UPDATE campaigns SET state='active' WHERE state='disputed';

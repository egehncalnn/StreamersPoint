ALTER TABLE connections ADD COLUMN sync_after timestamptz NOT NULL DEFAULT now(), ADD COLUMN last_error text;
--> statement-breakpoint
CREATE INDEX sync_due ON connections (provider,sync_after);
--> statement-breakpoint
CREATE INDEX channel_series ON metrics(uid,provider,measured);

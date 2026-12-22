CREATE TABLE collector_status (provider text PRIMARY KEY, heartbeat timestamptz NOT NULL, last_sample timestamptz);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS kick_queue_due ON connections(sync_after) WHERE provider='Kick';
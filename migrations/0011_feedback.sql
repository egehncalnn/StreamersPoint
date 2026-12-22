CREATE TABLE creator_feedback (
 deal uuid PRIMARY KEY REFERENCES contracts(deal) ON DELETE CASCADE,
 stars integer NOT NULL CHECK(stars BETWEEN 1 AND 5),
 created timestamptz NOT NULL DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX metrics_latest_channel ON metrics(uid,provider,external,measured DESC,id DESC);

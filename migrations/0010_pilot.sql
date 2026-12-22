CREATE TABLE brand_feedback(deal uuid PRIMARY KEY REFERENCES contracts(deal) ON DELETE CASCADE, stars integer NOT NULL CHECK(stars BETWEEN 1 AND 5),created timestamptz NOT NULL DEFAULT now());
--> statement-breakpoint
CREATE TABLE promo_links(deal uuid PRIMARY KEY REFERENCES contracts(deal) ON DELETE CASCADE,code uuid UNIQUE NOT NULL DEFAULT gen_random_uuid());
--> statement-breakpoint
CREATE TABLE promo_counts(code uuid REFERENCES promo_links(code) ON DELETE CASCADE, day date NOT NULL DEFAULT (now() at time zone 'UTC')::date, visits integer NOT NULL DEFAULT 0,clicks integer NOT NULL DEFAULT 0,PRIMARY KEY(code,day));
--> statement-breakpoint
CREATE INDEX metrics_visit ON metrics(uid,provider,external,measured);

--> statement-breakpoint
ALTER TABLE payments ADD COLUMN refunded timestamptz, ADD CONSTRAINT refunded_only_after_payment CHECK(refunded IS NULL OR paid IS NOT NULL);

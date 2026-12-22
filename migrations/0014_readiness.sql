ALTER TABLE preferences ADD COLUMN mute_messages boolean NOT NULL DEFAULT false, ADD COLUMN mute_offers boolean NOT NULL DEFAULT false, ADD COLUMN mute_campaigns boolean NOT NULL DEFAULT false;
--> statement-breakpoint
CREATE TABLE activity_days(uid text NOT NULL REFERENCES users(id) ON DELETE CASCADE, day date NOT NULL, first_seen timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(uid,day));
--> statement-breakpoint
CREATE TABLE service_events(id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,area varchar(40) NOT NULL,occurred timestamptz DEFAULT now() NOT NULL);
--> statement-breakpoint
CREATE INDEX service_events_time ON service_events(occurred);
--> statement-breakpoint
ALTER TABLE preferences ADD COLUMN portfolio boolean NOT NULL DEFAULT false,ADD COLUMN exact_match boolean NOT NULL DEFAULT false;
CREATE TABLE staff_permissions(uid text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,scope text NOT NULL CHECK(scope in ('super','moderator','support','finance','verification')));
--> statement-breakpoint
INSERT INTO staff_permissions SELECT user_id,'super' FROM memberships WHERE role='admin';
--> statement-breakpoint
ALTER TABLE preferences ADD COLUMN mail boolean DEFAULT false;
--> statement-breakpoint
ALTER TABLE notices ADD COLUMN mailed timestamptz;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS review_queue ON reviews(kind,created);

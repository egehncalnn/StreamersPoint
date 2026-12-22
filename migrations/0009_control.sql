CREATE TABLE market_limits(uid text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,reason text NOT NULL,created timestamptz NOT NULL DEFAULT now());
--> statement-breakpoint
ALTER TABLE campaigns ADD COLUMN held boolean NOT NULL DEFAULT false;
--> statement-breakpoint
CREATE TABLE operations_log(id serial PRIMARY KEY,actor text REFERENCES users(id) ON DELETE SET NULL,kind text NOT NULL,subject text NOT NULL,note text NOT NULL,created timestamptz NOT NULL DEFAULT now());
--> statement-breakpoint
CREATE TABLE tickets(id serial PRIMARY KEY,owner text NOT NULL REFERENCES users(id) ON DELETE CASCADE,topic text NOT NULL,title text NOT NULL,stage text NOT NULL DEFAULT 'open' CHECK(stage IN ('open','answered','closed')),version integer NOT NULL DEFAULT 0,updated timestamptz NOT NULL DEFAULT now());
--> statement-breakpoint
CREATE INDEX ticket_queue ON tickets(stage,updated);
--> statement-breakpoint
CREATE INDEX ticket_owner ON tickets(owner,updated);
--> statement-breakpoint
CREATE TABLE ticket_posts(id serial PRIMARY KEY,ticket integer NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,staff boolean NOT NULL,body text NOT NULL,created timestamptz NOT NULL DEFAULT now());
--> statement-breakpoint
CREATE INDEX ticket_log ON ticket_posts(ticket,id);
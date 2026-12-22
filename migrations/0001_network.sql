CREATE TABLE campaigns (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), brand text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 title text NOT NULL, brief jsonb NOT NULL, total bigint NOT NULL CHECK(total>0), fee bigint NOT NULL CHECK(fee>0 and fee<=total),
 slots integer NOT NULL CHECK(slots>0), deadline date NOT NULL, starts date NOT NULL, ends date NOT NULL,
 state text NOT NULL DEFAULT 'draft' CHECK(state in ('draft','review','published','recruiting','active','completed','cancelled','disputed')),
 created timestamptz NOT NULL DEFAULT now(), CHECK(deadline<=starts AND starts<=ends));
--> statement-breakpoint
CREATE INDEX campaign_search ON campaigns(state,deadline);
--> statement-breakpoint
CREATE INDEX brand_campaign ON campaigns(brand);
--> statement-breakpoint
CREATE TABLE applications (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), campaign uuid NOT NULL REFERENCES campaigns ON DELETE CASCADE,
 creator text NOT NULL REFERENCES users(id) ON DELETE CASCADE, note text NOT NULL, state text NOT NULL DEFAULT 'applied',
 turn text NOT NULL REFERENCES users(id) ON DELETE CASCADE, created timestamptz NOT NULL DEFAULT now(), UNIQUE(campaign,creator));
--> statement-breakpoint
CREATE INDEX creator_applications ON applications(creator);
--> statement-breakpoint
CREATE TABLE revisions (
 id serial PRIMARY KEY, deal uuid NOT NULL REFERENCES applications ON DELETE CASCADE,
 author text NOT NULL REFERENCES users(id) ON DELETE CASCADE, amount bigint NOT NULL CHECK(amount>0),
 terms text NOT NULL, created timestamptz NOT NULL DEFAULT now());
--> statement-breakpoint
CREATE INDEX revision_history ON revisions(deal,id);
--> statement-breakpoint
CREATE TABLE contracts (
 deal uuid PRIMARY KEY REFERENCES applications ON DELETE CASCADE, revision integer NOT NULL REFERENCES revisions ON DELETE CASCADE,
 snapshot jsonb NOT NULL, accepted timestamptz NOT NULL DEFAULT now());
--> statement-breakpoint
CREATE TABLE deliverables (
 deal uuid PRIMARY KEY REFERENCES contracts ON DELETE CASCADE, proof text NOT NULL, note text NOT NULL,
 submitted timestamptz DEFAULT now(), approved timestamptz);
--> statement-breakpoint
CREATE TABLE payments (
 deal uuid PRIMARY KEY REFERENCES contracts ON DELETE CASCADE, cents bigint NOT NULL CHECK(cents>0),
 commission integer NOT NULL CHECK(commission between 0 and 10000), created timestamptz DEFAULT now(), paid timestamptz);
--> statement-breakpoint
CREATE TABLE messages (
 id serial PRIMARY KEY, deal uuid NOT NULL REFERENCES applications ON DELETE CASCADE,
 sender text NOT NULL REFERENCES users(id) ON DELETE CASCADE, body text NOT NULL,
 created timestamptz DEFAULT now(), seen timestamptz);
--> statement-breakpoint
CREATE INDEX chat_thread ON messages(deal,id);
--> statement-breakpoint
CREATE TABLE notices (id serial PRIMARY KEY, recipient text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 event text NOT NULL, created timestamptz DEFAULT now(), seen timestamptz);
--> statement-breakpoint
CREATE INDEX inbox ON notices(recipient,created);
--> statement-breakpoint
CREATE TABLE links (actor text NOT NULL REFERENCES users(id) ON DELETE CASCADE, target text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 kind text NOT NULL, PRIMARY KEY(actor,target,kind), CHECK(actor<>target));
--> statement-breakpoint
CREATE TABLE preferences (uid text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 alerts boolean DEFAULT true, rankings boolean DEFAULT false, metrics boolean DEFAULT false, paused boolean DEFAULT false);
--> statement-breakpoint
CREATE TABLE reviews (id serial PRIMARY KEY, owner text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 kind text NOT NULL, body text NOT NULL, deal uuid REFERENCES applications ON DELETE CASCADE,
 decision text, created timestamptz DEFAULT now());
--> statement-breakpoint
CREATE TABLE settings (id integer PRIMARY KEY CHECK(id=1), commission integer NOT NULL CHECK(commission between 0 and 10000));
--> statement-breakpoint
INSERT INTO settings VALUES(1,0);
--> statement-breakpoint
CREATE TABLE connections (uid text NOT NULL REFERENCES users(id) ON DELETE CASCADE, provider text NOT NULL,
 external text NOT NULL, slug text NOT NULL, updated timestamptz DEFAULT now(), PRIMARY KEY(uid,provider), UNIQUE(provider,external));
--> statement-breakpoint
CREATE TABLE metrics (id serial PRIMARY KEY, uid text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 provider text NOT NULL, slug text NOT NULL, viewers integer, live boolean NOT NULL, category text,
 started text, measured timestamptz DEFAULT now());
--> statement-breakpoint
CREATE INDEX metric_lookup ON metrics(uid,measured);
--> statement-breakpoint
CREATE TABLE oauth_requests (state text PRIMARY KEY, uid text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 verifier text NOT NULL, expires timestamptz NOT NULL);
--> statement-breakpoint
CREATE TABLE archives (uid text NOT NULL REFERENCES users(id) ON DELETE CASCADE,deal uuid NOT NULL REFERENCES applications ON DELETE CASCADE,PRIMARY KEY(uid,deal));

--> statement-breakpoint
CREATE TABLE attachments(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),deal uuid NOT NULL REFERENCES applications ON DELETE CASCADE, data text NOT NULL);
--> statement-breakpoint
ALTER TABLE messages ADD COLUMN attachment uuid REFERENCES attachments ON DELETE SET NULL;
--> statement-breakpoint
CREATE TABLE brand_checks(uid text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, reviewed timestamptz NOT NULL DEFAULT now());
--> statement-breakpoint
CREATE TABLE signals(id serial PRIMARY KEY,uid text NOT NULL REFERENCES users(id) ON DELETE CASCADE,level text NOT NULL,created timestamptz DEFAULT now());

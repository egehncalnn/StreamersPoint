CREATE TABLE stream_history (
id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
uid text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
platform text NOT NULL, started timestamptz NOT NULL, duration integer NOT NULL,
average numeric(11,2), peak integer, category text NOT NULL,
UNIQUE(uid,platform,started)
);
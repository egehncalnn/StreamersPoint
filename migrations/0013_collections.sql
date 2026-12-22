CREATE TABLE favorite_groups(actor text NOT NULL,target text NOT NULL,kind text NOT NULL DEFAULT 'favorite' CHECK(kind='favorite'),label text NOT NULL CHECK(length(label) BETWEEN 1 AND 42), PRIMARY KEY(actor,target,label), FOREIGN KEY(actor,target,kind) REFERENCES links(actor,target,kind) ON DELETE CASCADE);
--> statement-breakpoint
CREATE INDEX favorite_labels ON favorite_groups(actor,label);
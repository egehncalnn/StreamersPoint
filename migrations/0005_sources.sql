ALTER TABLE metrics ADD COLUMN external text;
--> statement-breakpoint
UPDATE metrics m SET external=c.external FROM connections c WHERE m.uid=c.uid AND m.provider=c.provider AND lower(m.slug)=lower(c.slug);
--> statement-breakpoint
CREATE INDEX metric_source ON metrics(uid,provider,external,measured);
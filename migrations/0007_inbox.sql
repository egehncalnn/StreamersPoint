ALTER TABLE notices ADD COLUMN deal uuid REFERENCES applications(id) ON DELETE CASCADE, ADD COLUMN kind text, ADD COLUMN message_id integer REFERENCES messages(id) ON DELETE SET NULL;
--> statement-breakpoint
CREATE INDEX notice_thread ON notices(recipient,deal,message_id) WHERE seen IS NULL;

CREATE TABLE sessions (digest TEXT PRIMARY KEY, teacher TEXT NOT NULL, expires INTEGER NOT NULL);
--> statement-breakpoint
ALTER TABLE rooms ADD COLUMN label TEXT;

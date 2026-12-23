CREATE TABLE rooms(code TEXT PRIMARY KEY,host TEXT NOT NULL,created INTEGER NOT NULL,stage TEXT NOT NULL DEFAULT 'open',results TEXT);
--> statement-breakpoint
CREATE TABLE entries(id TEXT PRIMARY KEY,room TEXT NOT NULL,alias TEXT NOT NULL,title TEXT NOT NULL,design TEXT NOT NULL,author TEXT NOT NULL,UNIQUE(room,alias));
--> statement-breakpoint
CREATE INDEX room_idx ON entries(room);

CREATE TABLE lottery_rooms (
  code TEXT PRIMARY KEY NOT NULL,
  revision INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  room_json TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX lottery_rooms_expires ON lottery_rooms(expires_at);

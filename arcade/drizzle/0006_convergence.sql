-- Short-lived invitations. Only the owner may publish game state.
CREATE TABLE convergence_rooms (
  room TEXT NOT NULL PRIMARY KEY,
  owner TEXT NOT NULL,
  slots INTEGER NOT NULL CHECK (slots BETWEEN 1 AND 7),
  started INTEGER NOT NULL,
  touched INTEGER NOT NULL,
  snapshot TEXT NOT NULL DEFAULT ''
);
--> statement-breakpoint
CREATE INDEX convergence_starts ON convergence_rooms(started);
--> statement-breakpoint
CREATE TABLE convergence_guests (
  room TEXT NOT NULL REFERENCES convergence_rooms(room) ON DELETE CASCADE,
  seat INTEGER NOT NULL CHECK (seat BETWEEN 1 AND 3),
  id TEXT NOT NULL,
  guest TEXT NOT NULL,
  touched INTEGER NOT NULL,
  input TEXT NOT NULL DEFAULT '',
  offer TEXT NOT NULL DEFAULT '',
  answer TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (room, seat)
);
